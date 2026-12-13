package com.military.management.service.impl;

import com.military.management.domain.Mission;
import com.military.management.domain.Officer;
import com.military.management.domain.Personnel;
import com.military.management.domain.Rank;
import com.military.management.domain.Soldier;
import com.military.management.dto.demo.OopDemoResponse;
import com.military.management.dto.demo.StructureDemoResponse;
import com.military.management.repository.MissionRepository;
import com.military.management.repository.PersonnelRepository;
import com.military.management.service.DemoService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Démonstrations pédagogiques.
 *
 * <p>Chaque collection est utilisée pour de vrai, puis expliquée en français
 * simple. C'est volontairement un service de démonstration : il ne remplace
 * pas les services métier, il montre comment choisir la bonne structure.</p>
 */
@Service
@Transactional(readOnly = true)
public class DemoServiceImpl implements DemoService {

    private final PersonnelRepository personnel;
    private final MissionRepository missions;

    public DemoServiceImpl(PersonnelRepository personnel, MissionRepository missions) {
        this.personnel = personnel;
        this.missions = missions;
    }

    // ==================================================================
    // POO
    // ==================================================================

    @Override
    public OopDemoResponse oopDemo() {
        List<Personnel> roster = loadRoster();

        String soldierExample = roster.stream()
                .filter(Soldier.class::isInstance)
                .map(p -> p.assignmentLabel() + " → " + p.monthlyAllowance() + " €")
                .findFirst()
                .orElse("Aucun soldat en base");

        String officerExample = roster.stream()
                .filter(Officer.class::isInstance)
                .map(p -> p.assignmentLabel() + " → " + p.monthlyAllowance() + " €")
                .findFirst()
                .orElse("Aucun officier en base");

        List<OopDemoResponse.Pillar> pillars = List.of(
                new OopDemoResponse.Pillar(
                        "1. Encapsulation",
                        "On cache les données dans des champs privés et on n'autorise les changements "
                                + "que par des méthodes qui vérifient les règles. Personne ne peut mettre "
                                + "un salaire négatif ou un nom vide directement.",
                        "private BigDecimal baseSalary; public void updateIdentity(...) { ... }",
                        "Les setters publics n'existent pas : Base.rename(), Personnel.updateIdentity(), "
                                + "Mission.start() contrôlent les invariants."
                ),
                new OopDemoResponse.Pillar(
                        "2. Abstraction",
                        "On expose seulement ce qui est utile et on cache les détails. Le service de mission "
                                + "ne connaît pas Soldier ou Officer : il connaît le contrat MissionAssignable.",
                        "public interface MissionAssignable { boolean canBeDeployed(); String assignmentLabel(); }",
                        "Mission.assign(Personnel) appelle person.canBeDeployed() sans savoir s'il s'agit "
                                + "d'un soldat ou d'un officier."
                ),
                new OopDemoResponse.Pillar(
                        "3. Héritage",
                        "Une classe enfant réutilise l'état et le comportement d'une classe parente. "
                                + "Soldier et Officer héritent de Personnel : matricule, nom, unité, compétences "
                                + "sont écrits une seule fois.",
                        "public abstract class Personnel { ... } public class Soldier extends Personnel { ... }",
                        "Soldat : " + soldierExample + " | Officier : " + officerExample
                ),
                new OopDemoResponse.Pillar(
                        "4. Polymorphisme",
                        "Le même appel produit un comportement différent selon l'objet réel. "
                                + "monthlyAllowance() ne fait pas la même chose pour un soldat (prime de spécialité) "
                                + "et pour un officier (prime de commandement).",
                        "BigDecimal allowance = person.monthlyAllowance(); // dispatch dynamique",
                        "La politique de promotion est aussi polymorphe : standard ou wartime, "
                                + "même contrat PromotionPolicy."
                )
        );

        List<String> polymorphicRoster = roster.stream()
                .limit(12)
                .map(p -> p.assignmentLabel() + " → solde " + p.monthlyAllowance() + " €")
                .toList();

        return new OopDemoResponse(
                "Les 4 piliers de la POO, illustrés par l'armée",
                "Un seul jeu de données, quatre façons de le penser. Les explications sont volontairement "
                        + "simples : si vous pouvez raconter chaque pilier avec un exemple militaire, "
                        + "vous pouvez le raconter en entretien.",
                pillars,
                polymorphicRoster
        );
    }

    // ==================================================================
    // STRUCTURES DE DONNÉES
    // ==================================================================

    @Override
    public StructureDemoResponse structureDemo() {
        List<Personnel> roster = loadRoster();
        List<Mission> allMissions = missions.findAll();

        // 1) ArrayList : la liste par défaut, accès par index rapide.
        List<String> arrayListNames = new ArrayList<>();
        roster.forEach(p -> arrayListNames.add(p.fullName()));

        // 2) LinkedList : ajout/retrait aux extrémités en O(1).
        LinkedList<String> patrol = new LinkedList<>();
        roster.stream().limit(5).forEach(p -> patrol.addLast(p.fullName()));
        patrol.addFirst("Sentinelle de garde");
        List<String> patrolOrder = new ArrayList<>(patrol);

        // 3) HashSet : unicité, aucun ordre garanti.
        Set<String> uniqueSkills = new HashSet<>();
        for (Personnel person : roster) {
            uniqueSkills.addAll(person.getSkills());
        }
        uniqueSkills.add("Tir de précision"); // doublon volontaire
        uniqueSkills.add("Tir de précision");

        // 4) LinkedHashSet : unicité + ordre d'insertion.
        Set<String> orderedSkills = new LinkedHashSet<>();
        for (Personnel person : roster) {
            orderedSkills.addAll(person.getSkills());
        }

        // 5) HashMap : recherche par clé en O(1) en moyenne.
        Map<String, Personnel> byMatricule = new HashMap<>();
        roster.forEach(p -> byMatricule.put(p.getMatricule(), p));

        // 6) TreeMap : clés triées, utile pour un rapport stable.
        Map<Rank, Long> rankCounts = new HashMap<>();
        roster.forEach(p -> rankCounts.merge(p.getRank(), 1L, Long::sum));
        Map<String, Long> byRank = new TreeMap<>();
        rankCounts.forEach((rank, count) -> byRank.put(rank.label(), count));

        // 7) ArrayDeque : file d'attente rapide (FIFO).
        Deque<String> missionQueue = new ArrayDeque<>();
        allMissions.stream().limit(5).forEach(m -> missionQueue.addLast(m.getCode()));

        // 8) PriorityQueue : la mission la plus prioritaire sort en premier.
        PriorityQueue<Mission> priorityQueue = new PriorityQueue<>(
                Comparator.comparingInt((Mission m) -> m.getPriority().weight())
                        .reversed()
                        .thenComparing(Mission::getCode)
        );
        priorityQueue.addAll(allMissions);
        List<String> priorityOrder = new ArrayList<>();
        while (!priorityQueue.isEmpty()) {
            Mission mission = priorityQueue.poll();
            priorityOrder.add(mission.getCode() + " — " + mission.getPriority().label());
        }

        List<StructureDemoResponse.StructureCard> cards = List.of(
                new StructureDemoResponse.StructureCard(
                        "ArrayList", "Liste",
                        "Stocker les militaires pour un affichage paginé.",
                        "Accès index O(1) · recherche O(n) · ajout en fin O(1) amorti",
                        "Un tableau redimensionnable. C'est le choix par défaut pour une liste : "
                                + "simple, compacte et très rapide en pratique grâce au cache CPU.",
                        arrayListNames.size()
                ),
                new StructureDemoResponse.StructureCard(
                        "LinkedList", "Liste chaînée",
                        "Gérer une patrouille : ajouter/retirer en tête et en queue.",
                        "Ajout/retrait aux extrémités O(1) · accès index O(n)",
                        "Chaque élément pointe vers le précédent et le suivant. Très bien pour une file "
                                + "ou une pile, moins bon pour lire au milieu (il faut parcourir les nœuds).",
                        patrol.size()
                ),
                new StructureDemoResponse.StructureCard(
                        "HashSet", "Ensemble",
                        "Éviter les doublons de compétences ou de matricules.",
                        "Ajout/contains O(1) en moyenne · pas d'ordre",
                        "Un ensemble qui utilise hashCode puis equals pour vérifier l'unicité. "
                                + "On ne peut pas lire « le 3e élément » : il n'y a pas d'index.",
                        uniqueSkills.size()
                ),
                new StructureDemoResponse.StructureCard(
                        "LinkedHashSet", "Ensemble ordonné",
                        "Compétences uniques affichées dans l'ordre de saisie.",
                        "Ajout/contains O(1) en moyenne · ordre d'insertion conservé",
                        "Comme HashSet, mais avec une liste chaînée interne qui garde l'ordre. "
                                + "Pratique quand l'ordre d'affichage doit être stable.",
                        orderedSkills.size()
                ),
                new StructureDemoResponse.StructureCard(
                        "HashMap", "Table associative",
                        "Retrouver un militaire par son matricule.",
                        "get/put O(1) en moyenne · clés uniques",
                        "hashCode choisit un bucket, equals retrouve la bonne clé. Si deux clés tombent "
                                + "dans le même bucket, on parle de collision : equals tranche.",
                        byMatricule.size()
                ),
                new StructureDemoResponse.StructureCard(
                        "TreeMap", "Table triée",
                        "Compter les effectifs par grade dans un ordre lisible.",
                        "get/put/contains O(log n) · clés triées",
                        "Un arbre rouge-noir maintient les clés triées. Plus lent qu'une HashMap, "
                                + "mais parfait quand on a besoin d'un parcours ordonné.",
                        byRank.size()
                ),
                new StructureDemoResponse.StructureCard(
                        "ArrayDeque", "File / pile",
                        "File d'attente des missions à traiter (FIFO).",
                        "Ajout/retrait aux deux extrémités O(1) · pas d'accès aléatoire",
                        "Un tableau circulaire très efficace. En pratique, on préfère ArrayDeque à "
                                + "LinkedList pour une file ou une pile.",
                        missionQueue.size()
                ),
                new StructureDemoResponse.StructureCard(
                        "PriorityQueue", "File de priorité",
                        "Traiter d'abord les missions critiques.",
                        "insertion O(log n) · extraction du min/max O(log n)",
                        "Un tas binaire. La mission la plus prioritaire sort en premier, "
                                + "sans trier toute la collection à chaque ajout.",
                        allMissions.size()
                )
        );

        List<String> uniqueSkillsList = uniqueSkills.stream().sorted().limit(15).toList();
        List<String> orderedSkillsList = orderedSkills.stream().limit(15).toList();

        Map<String, String> personnelByMatricule = new LinkedHashMap<>();
        byMatricule.values().stream()
                .limit(10)
                .forEach(p -> personnelByMatricule.put(p.getMatricule(), p.fullName()));

        return new StructureDemoResponse(
                "Choisir la bonne structure de données",
                "Il n'y a pas de « meilleure collection » universelle. Il y a une collection adaptée "
                        + "à l'opération que vous faites le plus souvent : lire par index, chercher par clé, "
                        + "trier, ou traiter par priorité.",
                cards,
                patrolOrder,
                priorityOrder,
                byRank,
                uniqueSkillsList,
                orderedSkillsList,
                personnelByMatricule,
                "Règle pratique : ArrayList par défaut ; HashSet pour l'unicité ; HashMap pour une "
                        + "recherche par clé ; TreeMap pour un ordre trié ; ArrayDeque pour une file ; "
                        + "PriorityQueue pour un ordre de priorité."
        );
    }

    private List<Personnel> loadRoster() {
        // EntityGraph sur findAll : l'unité est chargée avec le personnel.
        // Sans cela, mapper le nom d'unité déclencherait une requête par personne (N+1).
        return personnel.findAll(PageRequest.of(0, 20, Sort.by("matricule"))).getContent();
    }
}
