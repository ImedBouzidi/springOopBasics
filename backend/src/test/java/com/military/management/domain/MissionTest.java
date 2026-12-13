package com.military.management.domain;

import com.military.management.exception.BusinessRuleException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Tests des invariants métier, sans Spring ni base de données. */
class MissionTest {

    private Unit unit;
    private Mission mission;

    @BeforeEach
    void setUp() {
        Base base = new Base("BT-07", "Base Terrestre 7", "Mourmelon");
        unit = new Unit("1RI", "1er Régiment d'Infanterie", UnitType.INFANTERIE, base);
        mission = new Mission("M-001", "Mission test", "Description",
                MissionPriority.HAUTE, LocalDate.now(), LocalDate.now().plusDays(3), unit);
    }

    @Test
    void start_withoutPersonnel_isRejected() {
        assertThatThrownBy(mission::start)
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("sans personnel");
    }

    @Test
    void cannotAssignInactivePerson() {
        Soldier soldier = new Soldier("MIL-1001", "Jean", "Dupont", Rank.SOLDAT,
                new BigDecimal("1800"), unit, Specialty.INFANTERIE);
        soldier.deactivate();

        assertThatThrownBy(() -> mission.assign(soldier))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("inactif");
    }

    @Test
    void fullLifecycle_plannedToCompleted() {
        Soldier soldier = new Soldier("MIL-1001", "Jean", "Dupont", Rank.SOLDAT,
                new BigDecimal("1800"), unit, Specialty.INFANTERIE);

        mission.assign(soldier);
        mission.start();
        assertThat(mission.getStatus()).isEqualTo(MissionStatus.EN_COURS);
        assertThat(mission.getAssignedPersonnel()).hasSize(1);

        mission.complete();
        assertThat(mission.getStatus()).isEqualTo(MissionStatus.TERMINEE);
        assertThat(mission.getEndDate()).isEqualTo(LocalDate.now());
    }

    @Test
    void duplicateAssignment_isRejected() {
        Soldier soldier = new Soldier("MIL-1001", "Jean", "Dupont", Rank.SOLDAT,
                new BigDecimal("1800"), unit, Specialty.INFANTERIE);
        mission.assign(soldier);

        assertThatThrownBy(() -> mission.assign(soldier))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("déjà affecté");
    }

    @Test
    void completedMission_cannotBeCancelled() {
        Soldier soldier = new Soldier("MIL-1001", "Jean", "Dupont", Rank.SOLDAT,
                new BigDecimal("1800"), unit, Specialty.INFANTERIE);
        mission.assign(soldier);
        mission.start();
        mission.complete();

        assertThatThrownBy(() -> mission.cancel("trop tard"))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("terminée");
    }
}
