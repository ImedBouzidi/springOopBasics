package com.military.management.config;

import com.military.management.domain.*;
import com.military.management.repository.BaseRepository;
import com.military.management.repository.MissionRepository;
import com.military.management.repository.PersonnelRepository;
import com.military.management.repository.UnitRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Jeu de données de démonstration.
 *
 * <p>Le seeder est un simple bean Spring : il utilise les mêmes repositories
 * que l'application, donc il respecte les règles métier et les relations JPA.
 * On ne l'active pas en production ({@code app.seed.enabled=false}).</p>
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final BaseRepository bases;
    private final UnitRepository units;
    private final PersonnelRepository personnel;
    private final MissionRepository missions;

    public DataInitializer(BaseRepository bases,
                           UnitRepository units,
                           PersonnelRepository personnel,
                           MissionRepository missions) {
        this.bases = bases;
        this.units = units;
        this.personnel = personnel;
        this.missions = missions;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (bases.count() > 0) {
            return;
        }

        Base baseTerre = bases.save(new Base("BT-07", "Base Terrestre 7", "Mourmelon"));
        Base baseAir = bases.save(new Base("BA-115", "Base Aérienne 115", "Orange"));
        Base baseMer = bases.save(new Base("BN-03", "Base Navale 3", "Toulon"));

        Unit ri = units.save(new Unit("1RI", "1er Régiment d'Infanterie", UnitType.INFANTERIE, baseTerre));
        Unit er = units.save(new Unit("2ER", "2e Escadron de Reconnaissance", UnitType.RENSEIGNEMENT, baseAir));
        Unit et = units.save(new Unit("ET-01", "Escadrille de Transport", UnitType.AERIENNE, baseAir));
        Unit cm = units.save(new Unit("CM-01", "Compagnie Médicale", UnitType.MEDICALE, baseTerre));
        Unit fs = units.save(new Unit("FS-03", "Flottille de Surface", UnitType.NAVALE, baseMer));

        Soldier jean = soldier("MIL-1001", "Jean", "Dupont", Rank.CAPORAL, "1900", ri, Specialty.INFANTERIE,
                "Tir de précision", "Premiers secours");
        jean.assignEquipment(new Equipment("FUS-001", EquipmentType.FUSIL, EquipmentCondition.BON));

        Soldier amelie = soldier("MIL-1002", "Amélie", "Martin", Rank.SOLDAT, "1800", ri, Specialty.TRANSMISSION,
                "Radio", "Cryptographie");

        Soldier karim = soldier("MIL-1003", "Karim", "Benali", Rank.SERGENT, "2200", er, Specialty.RENSEIGNEMENT,
                "Analyse", "Drone");

        Soldier sophie = soldier("MIL-1004", "Sophie", "Laurent", Rank.CAPORAL, "1950", cm, Specialty.MEDICAL,
                "Premiers secours", "Chirurgie");

        Soldier lucas = soldier("MIL-1005", "Lucas", "Moreau", Rank.SOLDAT, "1800", et, Specialty.PILOTAGE,
                "Navigation", "Météo");

        Soldier nadia = soldier("MIL-1006", "Nadia", "Cherif", Rank.SOLDAT, "1850", fs, Specialty.BLINDES,
                "Pilotage", "Tir de précision");

        Officer pierre = officer("MIL-2001", "Pierre", "Garnier", Rank.COMMANDANT, "3800", ri, 3, true,
                "Stratégie", "Commandement");
        Officer claire = officer("MIL-2002", "Claire", "Dubois", Rank.CAPITAINE, "3300", er, 2, false,
                "Renseignement", "Analyse");
        Officer hugo = officer("MIL-2003", "Hugo", "Petit", Rank.LIEUTENANT, "2800", et, 1, false,
                "Navigation", "Météo");
        Officer isabelle = officer("MIL-2004", "Isabelle", "Roche", Rank.COLONEL, "4500", cm, 5, true,
                "Logistique", "Médecine");
        Officer marc = officer("MIL-2005", "Marc", "Vasseur", Rank.GENERAL, "6000", ri, 5, true,
                "Stratégie", "Diplomatie");

        personnel.saveAll(List.of(jean, amelie, karim, sophie, lucas, nadia,
                pierre, claire, hugo, isabelle, marc));

        Mission aubeClaire = new Mission("M-2026-01", "Opération Aube Claire",
                "Sécurisation d'un secteur urbain et assistance aux populations.",
                MissionPriority.CRITIQUE,
                LocalDate.now().plusDays(3), LocalDate.now().plusDays(10), ri);
        aubeClaire.assign(jean);
        aubeClaire.assign(amelie);
        aubeClaire.assign(pierre);

        Mission reconnaissance = new Mission("M-2026-02", "Reconnaissance Sectorielle",
                "Reconnaissance par drone et analyse du renseignement.",
                MissionPriority.HAUTE,
                LocalDate.now().plusDays(1), LocalDate.now().plusDays(4), er);
        reconnaissance.assign(karim);
        reconnaissance.assign(claire);

        Mission evacuation = new Mission("M-2026-03", "Évacuation Sanitaire",
                "Évacuation médicale d'urgence d'un détachement isolé.",
                MissionPriority.NORMALE,
                LocalDate.now().minusDays(1), LocalDate.now().plusDays(2), cm);
        evacuation.assign(sophie);
        evacuation.assign(isabelle);
        evacuation.start();

        Mission convoi = new Mission("M-2026-04", "Convoi Logistique",
                "Acheminement de matériel et de vivres vers le secteur nord.",
                MissionPriority.BASSE,
                LocalDate.now().plusDays(5), LocalDate.now().plusDays(8), ri);
        convoi.assign(lucas);

        Mission maritime = new Mission("M-2026-05", "Surveillance Maritime",
                "Patrouille de surveillance des approches portuaires.",
                MissionPriority.HAUTE,
                LocalDate.now().minusDays(10), LocalDate.now().minusDays(5), fs);
        maritime.assign(nadia);
        maritime.assign(hugo);
        maritime.start();
        maritime.complete();

        missions.saveAll(List.of(aubeClaire, reconnaissance, evacuation, convoi, maritime));

        log.info("Données de démonstration chargées : {} bases, {} unités, {} militaires, {} missions",
                bases.count(), units.count(), personnel.count(), missions.count());
    }

    private Soldier soldier(String matricule,
                            String firstName,
                            String lastName,
                            Rank rank,
                            String salary,
                            Unit unit,
                            Specialty specialty,
                            String... skills) {
        Soldier soldier = new Soldier(matricule, firstName, lastName, rank,
                new BigDecimal(salary), unit, specialty);
        soldier.replaceSkills(java.util.Arrays.stream(skills)
                .collect(java.util.stream.Collectors.toCollection(java.util.LinkedHashSet::new)));
        return soldier;
    }

    private Officer officer(String matricule,
                            String firstName,
                            String lastName,
                            Rank rank,
                            String salary,
                            Unit unit,
                            int commandLevel,
                            boolean staff,
                            String... skills) {
        Officer officer = new Officer(matricule, firstName, lastName, rank,
                new BigDecimal(salary), unit, commandLevel);
        if (staff) {
            officer.assignToStaff();
        }
        officer.replaceSkills(java.util.Arrays.stream(skills)
                .collect(java.util.stream.Collectors.toCollection(java.util.LinkedHashSet::new)));
        return officer;
    }
}
