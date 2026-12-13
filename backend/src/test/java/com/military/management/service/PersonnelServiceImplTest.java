package com.military.management.service;

import com.military.management.domain.*;
import com.military.management.dto.personnel.*;
import com.military.management.exception.BusinessRuleException;
import com.military.management.exception.DuplicateMatriculeException;
import com.military.management.exception.InvalidRequestException;
import com.military.management.mapper.PersonnelMapper;
import com.military.management.oop.PromotionPolicy;
import com.military.management.oop.StandardPromotionPolicy;
import com.military.management.oop.WartimePromotionPolicy;
import com.military.management.repository.PersonnelRepository;
import com.military.management.repository.UnitRepository;
import com.military.management.service.impl.PersonnelServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Tests unitaires : aucun Spring, aucune base de données.
 * On injecte des mocks et on vérifie les règles métier.
 */
@ExtendWith(MockitoExtension.class)
class PersonnelServiceImplTest {

    @Mock
    private PersonnelRepository personnel;

    @Mock
    private UnitRepository units;

    private PersonnelServiceImpl service;
    private Unit unit;

    @BeforeEach
    void setUp() {
        Map<String, PromotionPolicy> policies = Map.of(
                "standardPromotionPolicy", new StandardPromotionPolicy(),
                "wartimePromotionPolicy", new WartimePromotionPolicy()
        );
        service = new PersonnelServiceImpl(personnel, units, new PersonnelMapper(), policies);

        Base base = new Base("BT-07", "Base Terrestre 7", "Mourmelon");
        unit = new Unit("1RI", "1er Régiment d'Infanterie", UnitType.INFANTERIE, base);
    }

    @Test
    void createSoldier_appliesSpecialtyBonus() {
        when(personnel.existsByMatricule("MIL-1001")).thenReturn(false);
        when(units.findDetailedById(1L)).thenReturn(Optional.of(unit));
        when(personnel.save(any(Personnel.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PersonnelResponse response = service.create(new PersonnelCreateRequest(
                "MIL-1001", "Jean", "Dupont", Rank.CAPORAL,
                new BigDecimal("1900"), 1L, Set.of("Tir de précision"),
                PersonnelType.SOLDAT, Specialty.INFANTERIE, null));

        assertThat(response.category()).isEqualTo("SOLDAT");
        assertThat(response.monthlyAllowance()).isEqualByComparingTo("2020");
        assertThat(response.specialty()).isEqualTo("INFANTERIE");
        verify(personnel).save(any(Personnel.class));
    }

    @Test
    void createOfficer_appliesCommandBonus() {
        when(personnel.existsByMatricule("MIL-2001")).thenReturn(false);
        when(units.findDetailedById(1L)).thenReturn(Optional.of(unit));
        when(personnel.save(any(Personnel.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PersonnelResponse response = service.create(new PersonnelCreateRequest(
                "MIL-2001", "Pierre", "Garnier", Rank.COMMANDANT,
                new BigDecimal("3300"), 1L, Set.of("Stratégie"),
                PersonnelType.OFFICIER, null, 2));

        assertThat(response.category()).isEqualTo("OFFICIER");
        assertThat(response.monthlyAllowance()).isEqualByComparingTo("3800");
        assertThat(response.commandLevel()).isEqualTo(2);
    }

    @Test
    void create_rejectsDuplicateMatricule_withoutSaving() {
        when(personnel.existsByMatricule("MIL-1001")).thenReturn(true);

        assertThatThrownBy(() -> service.create(new PersonnelCreateRequest(
                "MIL-1001", "Jean", "Dupont", Rank.SOLDAT,
                new BigDecimal("1800"), 1L, Set.of(),
                PersonnelType.SOLDAT, Specialty.INFANTERIE, null)))
                .isInstanceOf(DuplicateMatriculeException.class);

        verify(personnel, never()).save(any());
    }

    @Test
    void createSoldier_requiresSpecialty() {
        when(personnel.existsByMatricule("MIL-1001")).thenReturn(false);
        when(units.findDetailedById(1L)).thenReturn(Optional.of(unit));

        assertThatThrownBy(() -> service.create(new PersonnelCreateRequest(
                "MIL-1001", "Jean", "Dupont", Rank.SOLDAT,
                new BigDecimal("1800"), 1L, Set.of(),
                PersonnelType.SOLDAT, null, null)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("spécialité");

        verify(personnel, never()).save(any());
    }

    @Test
    void promote_standardPolicy_goesToNextRank() {
        Soldier soldier = new Soldier("MIL-1001", "Jean", "Dupont", Rank.CAPORAL,
                new BigDecimal("1900"), unit, Specialty.INFANTERIE);
        when(personnel.findDetailedById(1L)).thenReturn(Optional.of(soldier));

        PromotionResponse response = service.promote(1L, "standardPromotionPolicy");

        assertThat(response.previousRank()).isEqualTo(Rank.CAPORAL);
        assertThat(response.newRank()).isEqualTo(Rank.SERGENT);
        assertThat(response.policy()).isEqualTo("standard");
    }

    @Test
    void promote_wartimePolicy_skipsOneRank() {
        Soldier soldier = new Soldier("MIL-1001", "Jean", "Dupont", Rank.CAPORAL,
                new BigDecimal("1900"), unit, Specialty.INFANTERIE);
        when(personnel.findDetailedById(1L)).thenReturn(Optional.of(soldier));

        PromotionResponse response = service.promote(1L, "wartimePromotionPolicy");

        assertThat(response.newRank()).isEqualTo(Rank.LIEUTENANT);
        assertThat(response.policy()).isEqualTo("wartime");
    }

    @Test
    void promote_general_cannotGoHigher() {
        Officer general = new Officer("MIL-2005", "Marc", "Vasseur", Rank.GENERAL,
                new BigDecimal("6000"), unit, 5);
        when(personnel.findDetailedById(5L)).thenReturn(Optional.of(general));

        assertThatThrownBy(() -> service.promote(5L, "standardPromotionPolicy"))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("supérieur");
    }

    @Test
    void promote_unknownPolicy_isRejected() {
        Soldier soldier = new Soldier("MIL-1001", "Jean", "Dupont", Rank.CAPORAL,
                new BigDecimal("1900"), unit, Specialty.INFANTERIE);
        when(personnel.findDetailedById(1L)).thenReturn(Optional.of(soldier));

        assertThatThrownBy(() -> service.promote(1L, "policie-inconnue"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("inconnue");
    }

    @Test
    void update_officer_rejectsSoldierSpecialty() {
        Officer officer = new Officer("MIL-2001", "Pierre", "Garnier", Rank.COMMANDANT,
                new BigDecimal("3800"), unit, 3);
        when(personnel.findDetailedById(1L)).thenReturn(Optional.of(officer));
        when(units.findDetailedById(1L)).thenReturn(Optional.of(unit));

        PersonnelUpdateRequest request = new PersonnelUpdateRequest(
                "Pierre", "Garnier", Rank.COMMANDANT, new BigDecimal("3800"),
                1L, Set.of(), Specialty.INFANTERIE, null);

        assertThatThrownBy(() -> service.update(1L, request))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("officier");
    }

    @Test
    void list_rejectsUnknownSortField() {
        assertThatThrownBy(() -> service.list(0, 10, "password,asc", null, null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("Tri non autorisé");
    }
}
