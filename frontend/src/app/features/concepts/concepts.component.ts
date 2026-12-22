import { HttpClient } from '@angular/common/http';
import { KeyValuePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AuthUser } from '../../core/models/auth.model';
import { OopDemo, StructureDemo } from '../../core/models/demo.model';
import { DemoService } from '../../core/services/demo.service';

type TabId = 'oop' | 'ioc' | 'jpa' | 'exceptions' | 'securite' | 'structures' | 'angular';

interface Tab {
  id: TabId;
  label: string;
  hint: string;
}

interface OopWalkthroughStep {
  label: string;
  title: string;
  explanation: string;
  code: string;
  result: string;
}

interface OopPillarDetail {
  title: string;
  explanation: string;
  code: string;
  source: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
}

interface ConceptDetail {
  name: string;
  summary: string;
  title: string;
  explanation: string;
  code: string;
  source: string;
  liveExample: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
}

interface StructureDetail extends ConceptDetail {
  family: string;
  complexity: string;
}

@Component({
  selector: 'app-concepts',
  standalone: true,
  imports: [KeyValuePipe],
  templateUrl: './concepts.component.html',
  styleUrl: './concepts.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConceptsComponent implements OnInit {
  private readonly demoApi = inject(DemoService);
  private readonly http = inject(HttpClient);

  @ViewChild('pillarDialog')
  private readonly pillarDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('iocDialog')
  private readonly iocDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('jpaDialog')
  private readonly jpaDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('zoomDialog')
  private readonly zoomDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('exceptionDialog')
  private readonly exceptionDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('securityDialog')
  private readonly securityDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('structureDialog')
  private readonly structureDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('hierarchyDialog')
  private readonly hierarchyDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('angularDialog')
  private readonly angularDialog!: ElementRef<HTMLDialogElement>;

  readonly zoomedImage = signal<{ src: string; alt: string } | null>(null);

  readonly tabs: Tab[] = [
    { id: 'oop', label: 'POO', hint: '4 piliers, interfaces, abstraites' },
    { id: 'ioc', label: 'IoC & Spring', hint: 'injection, beans, stratégies' },
    { id: 'jpa', label: 'JPA', hint: 'mapping, EAGER/LAZY, N+1, DTO' },
    { id: 'exceptions', label: 'Exceptions', hint: 'checked, unchecked, handler' },
    { id: 'securite', label: 'Sécurité', hint: 'JWT, login/logout, rôles' },
    { id: 'structures', label: 'Structures', hint: 'List, Set, Map, Queue' },
    { id: 'angular', label: 'Angular 19', hint: 'signals, control flow, HTTP' }
  ];

  readonly activeTab = signal<TabId>('oop');
  readonly activeOopStep = signal(0);
  readonly selectedPillarIndex = signal<number | null>(null);
  readonly selectedIocIndex = signal<number | null>(null);
  readonly activeJpaStep = signal(0);
  readonly selectedJpaIndex = signal<number | null>(null);
  readonly activeExceptionStep = signal(0);
  readonly selectedExceptionIndex = signal<number | null>(null);
  readonly activeSecurityStep = signal(0);
  readonly selectedSecurityIndex = signal<number | null>(null);
  readonly activeStructureStep = signal(0);
  readonly selectedStructureIndex = signal<number | null>(null);
  readonly activeAngularStep = signal(0);
  readonly selectedAngularIndex = signal<number | null>(null);
  readonly oop = signal<OopDemo | null>(null);
  readonly structures = signal<StructureDemo | null>(null);
  readonly loading = signal(true);
  readonly reportText = signal<string | null>(null);
  readonly reportError = signal<string | null>(null);
  readonly reportLoading = signal(false);
  readonly profile = signal<AuthUser | null>(null);
  readonly profileLoading = signal(false);
  readonly profileError = signal<string | null>(null);

  readonly oopSteps: OopWalkthroughStep[] = [
    {
      label: 'Le contrat',
      title: 'Une mission demande une capacité, pas un type concret',
      explanation: 'MissionAssignable décrit les capacités utiles au déploiement. Personnel le met en œuvre; Mission reçoit le type abstrait Personnel, pas Soldier ou Officer.',
      code: `public interface MissionAssignable {
    String getMatricule();
    boolean canBeDeployed();
    String assignmentLabel();
}`,
      result: 'Un même rôle peut être partagé par différentes classes.'
    },
    {
      label: 'Le socle',
      title: 'Les données communes sont protégées',
      explanation: 'Personnel centralise identité, grade et unité. Ses champs restent privés; les changements passent par des méthodes métier qui valident les règles.',
      code: `public abstract class Personnel implements MissionAssignable {
    private String matricule;
    private Rank rank;

    public void promoteTo(Rank target) {
        if (target == null) {
            throw new BusinessRuleException("Le grade cible est obligatoire");
        }
        if (!target.isHigherThan(this.rank)) {
            throw new BusinessRuleException("Le grade cible doit être supérieur "
                + "au grade actuel (" + this.rank.label() + ")");
        }
        this.rank = target;
    }
}`,
      result: 'L’identité commune est écrite une fois et les règles restent dans le domaine.'
    },
    {
      label: 'Les variantes',
      title: 'Soldat et officier partagent un parent, pas un calcul',
      explanation: 'Chaque sous-classe redéfinit monthlyAllowance(). La spécialité du soldat et le niveau de commandement de l’officier produisent des primes différentes.',
      code: `// Soldier
public BigDecimal monthlyAllowance() {
    return getBaseSalary().add(specialty.monthlyBonus());
}

// Officer
public BigDecimal monthlyAllowance() {
    return getBaseSalary().add(
        BigDecimal.valueOf(commandLevel * 250L)
    );
}`,
      result: 'L’héritage réutilise le socle; chaque rôle garde son comportement métier.'
    },
    {
      label: 'À l’exécution',
      title: 'Même appel, comportement choisi selon l’objet réel',
      explanation: 'Le code manipule un Personnel. Java choisit l’implémentation redéfinie correspondant à l’objet: Soldier ou Officer.',
      code: `Personnel personnel = soldier; // ou officer

BigDecimal allowance = personnel.monthlyAllowance();
mission.assign(personnel); // vérifie canBeDeployed()

// Le type concret décide du calcul de solde.`,
      result: 'Le calcul reste polymorphe; Mission vérifie ensuite si le personnel est déployable.'
    }
  ];

  readonly oopPillarDetails: OopPillarDetail[] = [
    {
      title: 'Protéger les données en faisant respecter les règles métier',
      explanation: 'Le matricule est privé et immuable après création. Une promotion passe par promoteTo(), qui refuse un grade manquant ou inférieur : les objets ne peuvent pas être placés dans un état incohérent.',
      code: `private String matricule;
private Rank rank;

public void promoteTo(Rank target) {
    if (target == null) {
        throw new BusinessRuleException("Le grade cible est obligatoire");
    }
    if (!target.isHigherThan(this.rank)) {
        throw new BusinessRuleException("Le grade doit être supérieur");
    }
    this.rank = target;
}`,
      source: 'domain/Personnel.java',
      image: '/images/oop/encapsulation.svg',
      imageAlt: 'Dossier de personnel sécurisé : matricule, grade et unité sont protégés par une validation avant mise à jour.',
      imageCaption: 'Un dossier personnel ne change qu’après vérification des règles.'
    },
    {
      title: 'Exprimer un contrat sans exposer son implémentation',
      explanation: 'Le contrat décrit ce qu’un militaire déployable sait faire. Mission peut utiliser ces capacités sans connaître les champs, le calcul de solde ou les détails d’un soldat et d’un officier.',
      code: `public interface MissionAssignable {
    String getMatricule();
    boolean canBeDeployed();
    String assignmentLabel();
}

public abstract class Personnel
        implements MissionAssignable {
    public abstract String category();
    public abstract BigDecimal monthlyAllowance();
}`,
      source: 'oop/MissionAssignable.java · domain/Personnel.java',
      image: '/images/oop/abstraction.svg',
      imageAlt: 'Un responsable de mission demande si un militaire peut être déployé sans avoir à connaître son rôle concret.',
      imageCaption: 'Le responsable demande une capacité commune, pas une classe particulière.'
    },
    {
      title: 'Partager le socle commun entre plusieurs rôles',
      explanation: 'Soldier et Officer sont tous deux des Personnel. Ils réutilisent l’identité, le grade et l’unité du parent, puis gardent leurs propres champs et règles métier.',
      code: `public class Soldier extends Personnel {
    private Specialty specialty;
    // identité et grade hérités
}

public class Officer extends Personnel {
    private int commandLevel;
    // identité et grade hérités
}`,
      source: 'domain/Soldier.java · domain/Officer.java',
      image: '/images/oop/inheritance.svg',
      imageAlt: 'Un modèle Personnel commun se décline en soldat avec spécialité et officier avec niveau de commandement.',
      imageCaption: 'Des rôles différents héritent d’une identité et de règles communes.'
    },
    {
      title: 'Laisser l’objet réel choisir le comportement',
      explanation: 'Une référence Personnel peut désigner un Soldier ou un Officer. À l’exécution, Java appelle automatiquement la méthode redéfinie de l’objet réel : prime de spécialité ou de commandement.',
      code: `for (Personnel person : roster) {
    BigDecimal allowance = person.monthlyAllowance();
    System.out.println(person.assignmentLabel()
        + " → " + allowance);
}

// Soldier : base + prime de spécialité
// Officer : base + niveau de commandement × 250`,
      source: 'domain/Personnel.java · domain/Soldier.java · domain/Officer.java',
      image: '/images/oop/polymorphism.svg',
      imageAlt: 'Une liste de personnel utilise le même appel de calcul; le résultat dépend du soldat ou de l’officier réel.',
      imageCaption: 'Le même ordre produit un calcul adapté au rôle réel de chaque personne.'
    },
    {
      title: 'Héritage — « est-un »',
      explanation: 'Soldier et Officer sont des Personnel : ils héritent de l’identité, du grade et de l’unité du parent, puis ajoutent leur propre spécialité. L’héritage réutilise le code, mais lie étroitement les classes entre elles.',
      code: `public class Soldier extends Personnel {
    private Specialty specialty;
}

public class Officer extends Personnel {
    private int commandLevel;
}`,
      source: 'domain/Soldier.java · domain/Officer.java',
      image: '/images/oop/inheritance.svg',
      imageAlt: 'Soldier et Officer héritent d’une classe Personnel commune ; chacun ajoute ses propres champs.',
      imageCaption: 'Des rôles différents partagent une identité commune via l’héritage.'
    },
    {
      title: 'Composition — « a-un »',
      explanation: 'Une Mission n’est pas un militaire : elle a un Personnel affecté via assign(). Un Personnel a une Unit et une Specialty. Chaque objet garde sa propre identité et son propre cycle de vie, sans être une sorte d’autre objet.',
      code: `mission.assign(personnel);   // Mission « a-un » Personnel

public class Personnel {
    private Unit unit;
    private Specialty specialty;
}`,
      source: 'oop/Mission.java · domain/Personnel.java',
      image: '/images/oop/composition.svg',
      imageAlt: 'Mission a un Personnel affecté ; Personnel a une Unit et une Specialty. Relation « a-un », pas « est-un ».',
      imageCaption: 'Chaque objet possède ses propres composants, avec un cycle de vie indépendant.'
    },
    {
      title: 'Héritage ou composition ?',
      explanation: 'L’héritage est réservé au vrai lien « est-un » (Soldier est un Personnel). La composition est le choix par défaut : moins de couplage, plus facile à tester, et les composants peuvent être échangés à l’exécution.',
      code: `// Héritage : seulement pour un vrai « est-un »
public class Soldier extends Personnel { ... }

// Composition : par défaut
mission.assign(personnel);
public class Personnel { private Unit unit; ... }`,
      source: 'Règle de conception (GoF)',
      image: '/images/oop/versus.svg',
      imageAlt: 'Comparaison héritage « est-un » couplé versus composition « a-un » découplée.',
      imageCaption: 'Préférez la composition ; n’utilisez l’héritage que pour une spécialisation vraie.'
    }
  ];

  readonly iocDetails: ConceptDetail[] = [
    {
      name: 'Injection par constructeur',
      summary: 'Les dépendances sont des champs final affectés une seule fois. Impossible d’oublier une dépendance : le code ne compile pas. Impossible de remplacer l’objet après coup : l’état reste cohérent.',
      title: 'Recevoir des dépendances déjà construites',
      explanation: 'Spring lit le constructeur, instancie chaque dépendance puis appelle le constructeur du service. Le code métier ne fait aucun new : il reçoit des objets déjà configurés, et ses champs final garantissent qu’ils ne changeront plus. Un test peut fournir des doublures en appelant simplement le même constructeur.',
      code: `public PersonnelServiceImpl(PersonnelRepository personnel,
                            UnitRepository units,
                            PersonnelMapper mapper,
                            Map<String, PromotionPolicy> policies) {
    this.personnel = personnel;
    this.units = units;
    this.mapper = mapper;
    this.policies = policies;
}`,
      source: 'service/impl/PersonnelServiceImpl.java',
      liveExample: 'PersonnelServiceImpl reçoit repository, mappers et la Map des stratégies de promotion dans un seul constructeur.',
      image: '/images/ioc/constructor-injection.svg',
      imageAlt: 'Quatre dépendances convergent vers le constructeur du service PersonnelServiceImpl, prêt à être utilisé.',
      imageCaption: 'Spring assemble le service à partir des dépendances déclarées.'
    },
    {
      name: 'Inversion de dépendance',
      summary: 'Le contrôleur dépend de l’interface PersonnelService, pas de PersonnelServiceImpl. On peut changer l’implémentation sans toucher au contrôleur. C’est le « D » de SOLID.',
      title: 'Dépendre du contrat, pas de l’implémentation',
      explanation: 'Le contrôleur ne connaît que l’interface PersonnelService. Spring injecte l’implémentation au démarrage ; un décorateur, un mock de test ou une autre implémentation peuvent la remplacer sans modifier une ligne du contrôleur. Le sens de la dépendance est inversé : c’est le détail qui dépend du contrat.',
      code: `@RestController
public class PersonnelController {
    private final PersonnelService service; // interface

    public PersonnelController(PersonnelService service) {
        this.service = service;
    }
}`,
      source: 'web/PersonnelController.java · service/PersonnelService.java',
      liveExample: 'Le contrôleur dépend de PersonnelService ; l’implémentation concrète n’apparaît nulle part dans son code.',
      image: '/images/ioc/dependency-inversion.svg',
      imageAlt: 'Le contrôleur dépend de l’interface PersonnelService, derrière laquelle production et mock sont interchangeables.',
      imageCaption: 'Le contrôleur ne connaît que le contrat ; l’implémentation reste interchangeable.'
    },
    {
      name: 'Polymorphisme injecté',
      summary: 'Spring injecte toutes les implémentations de PromotionPolicy dans une Map<nom du bean, stratégie>. On choisit la stratégie par son nom dans la requête HTTP, sans if/else géant.',
      title: 'Une Map de stratégies sélectionnée par son nom',
      explanation: 'Spring injecte toutes les implémentations de PromotionPolicy dans une Map dont la clé est le nom du bean. La requête HTTP fournit ce nom et le service choisit la stratégie correspondante. Ajouter une politique revient à déclarer un nouveau bean : aucun if/else ni switch à maintenir.',
      code: `@Component("standardPromotionPolicy")
@Primary
class StandardPromotionPolicy implements PromotionPolicy { ... }

@Component("wartimePromotionPolicy")
class WartimePromotionPolicy implements PromotionPolicy { ... }`,
      source: 'service/impl/PersonnelServiceImpl.java · service/promotion/*.java',
      liveExample: 'standardPromotionPolicy (@Primary) et wartimePromotionPolicy cohabitent ; policy=wartimePromotionPolicy sélectionne la seconde.',
      image: '/images/ioc/injected-polymorphism.svg',
      imageAlt: 'Une requête HTTP choisit une stratégie de promotion dans une Map de beans, puis l’implémentation correspondante s’exécute.',
      imageCaption: 'Le nom du bean choisit la stratégie, sans if/else.'
    },
    {
      name: 'Portée des beans',
      summary: 'Par défaut, un bean Spring est un singleton : une seule instance pour toute l’application. C’est sans danger ici car les services sont sans état (pas de champ modifié pendant une requête). Les entités JPA, elles, ne sont pas des beans.',
      title: 'Un singleton sans état, partagé par toutes les requêtes',
      explanation: 'Spring crée une seule instance par bean et la réutilise pour toutes les requêtes. Le partage est sûr parce que les services ne stockent aucune donnée de requête dans leurs champs. Les entités JPA, elles, ne sont pas des beans : leur cycle de vie est géré par la persistance.',
      code: `@Service // portée singleton par défaut
public class PersonnelServiceImpl implements PersonnelService {

    private final PersonnelRepository repository; // dépendance

    // aucune donnée de requête dans un champ
}`,
      source: '@Service · @Component · @RestController',
      liveExample: 'PersonnelServiceImpl est un singleton : chaque requête repart sans laisser d’état derrière elle.',
      image: '/images/ioc/bean-scope.svg',
      imageAlt: 'Trois requêtes réutilisent la même instance singleton du service, sans conserver d’état entre elles.',
      imageCaption: 'Une seule instance de service, sans état de requête.'
    }
  ];

  readonly jpaSteps: OopWalkthroughStep[] = [
    {
      label: 'Le mapping',
      title: 'Une entité est une table vue par des objets',
      explanation: 'Une classe @Entity décrit une table : @Id pour la clé, @Column pour les colonnes, @Enumerated pour stocker un enum en texte. Les relations ne copient pas les objets : elles pointent vers d’autres lignes.',
      code: `@Entity
@Table(name = "missions")
public class Mission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private MissionStatus status;

    @Version
    private long version;
}`,
      result: 'La table missions et la classe Mission restent synchronisées par Hibernate.'
    },
    {
      label: 'EAGER',
      title: 'Charger tout de suite ce qui est toujours affiché',
      explanation: 'Unit.base et Mission.unit sont EAGER : le nom de l’unité apparaît dans toutes les listes. Une jointure dans la même requête évite un aller-retour supplémentaire par ligne.',
      code: `@ManyToOne(fetch = FetchType.EAGER, optional = false)
@JoinColumn(name = "unit_id", nullable = false)
private Unit unit;

// Une requête ramène la mission ET son unité.`,
      result: 'La mission et son unité arrivent ensemble, sans requête supplémentaire.'
    },
    {
      label: 'LAZY',
      title: 'Ne pas suivre une collection sans raison',
      explanation: 'Les compétences, les missions d’un militaire et le personnel d’une mission sont LAZY. Charger 500 militaires ne doit pas déclencher 500 requêtes pour des collections rarement affichées.',
      code: `@ManyToMany(fetch = FetchType.LAZY)
private Set<Personnel> assignedPersonnel
        = new LinkedHashSet<>();

// Hors transaction, l’accès déclenche
// une LazyInitializationException.`,
      result: 'La collection ne coûte rien tant qu’on ne la parcourt pas.'
    },
    {
      label: 'N+1',
      title: 'Compter les requêtes, pas seulement les lignes',
      explanation: 'Une liste charge N missions en une requête. Si chaque affichage appelle ensuite getUnit().getName() ou getAssignedPersonnel().size(), Hibernate émet N requêtes supplémentaires. La solution est une requête adaptée au cas d’usage, pas un EAGER global.',
      code: `List<Mission> missions = repository.findAll(); // 1

for (Mission m : missions) {
    m.getAssignedPersonnel().size(); // +1 par mission
}

@EntityGraph(attributePaths = {"unit", "assignedPersonnel", "assignedPersonnel.unit"})
@Query("select m from Mission m where m.id = :id")
Optional<Mission> findDetailedById(Long id);`,
      result: 'Le détail joint tout en une requête ; la liste reste une projection.'
    }
  ];

  readonly jpaDetails: ConceptDetail[] = [
    {
      name: 'Entité & table',
      summary: 'Une classe @Entity décrit une table ; @Id, @Enumerated et @Version rendent le mapping explicite.',
      title: 'Relier un objet Java à une table SQL',
      explanation: 'Hibernate traduit les annotations en SQL : la classe devient une table, les champs deviennent des colonnes et l’identifiant devient la clé primaire. Le schéma n’est pas deviné : il est déclaré dans le code, au même endroit que les règles métier.',
      code: `@Entity
@Table(name = "missions")
public class Mission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MissionStatus status;

    @Version
    private long version;
}`,
      source: 'domain/Mission.java · domain/Personnel.java',
      liveExample: 'Mission → missions ; Personnel → personnel, Soldier → soldiers, Officer → officers.',
      image: '/images/jpa/entity-mapping.svg',
      imageAlt: 'La classe Java Mission et la table SQL missions sont reliées par Hibernate champ par champ.',
      imageCaption: 'Le mapping relie chaque objet à sa table et chaque champ à sa colonne.'
    },
    {
      name: 'EAGER maîtrisé',
      summary: 'Unit.base et Mission.unit sont chargés avec leur parent : une jointure, pas d’aller-retour.',
      title: 'Une jointure assumée pour un champ toujours affiché',
      explanation: 'EAGER ne signifie pas « charger toute la base ». Ici la relation pointe vers une seule ligne, petite et presque toujours affichée. La jointure est donc rentable : une requête ramène la mission et son unité, sans N+1.',
      code: `@ManyToOne(fetch = FetchType.EAGER, optional = false)
@JoinColumn(name = "unit_id", nullable = false)
private Unit unit;

// Unit.base est également EAGER :
// une unité arrive avec sa base.`,
      source: 'domain/Mission.java · domain/Unit.java',
      liveExample: 'La liste des missions affiche le nom de l’unité sans requête supplémentaire.',
      image: '/images/jpa/eager-join.svg',
      imageAlt: 'La table missions et la table units sont jointes en une seule requête grâce à unit_id.',
      imageCaption: 'Une seule requête SQL ramène la mission et son unité.'
    },
    {
      name: 'LAZY & LazyInitializationException',
      summary: 'Les collections se chargent au premier accès. Hors transaction, Hibernate lève LazyInitializationException.',
      title: 'Charger une collection seulement quand on la parcourt',
      explanation: 'LAZY retourne un proxy. Tant qu’on ne touche pas à la collection, aucune requête n’est émise. Mais si la session est déjà fermée quand le mapper ou le template l’utilise, le proxy ne peut plus se charger : il faut lire les données dans la transaction ou les projeter dans un DTO.',
      code: `@ManyToMany(mappedBy = "assignedPersonnel",
            fetch = FetchType.LAZY)
private Set<Mission> missions = new LinkedHashSet<>();

// Dans le service, avant la fin de la transaction :
int count = person.getMissions().size();`,
      source: 'domain/Personnel.java · domain/Unit.java',
      liveExample: 'La fiche personnel charge unit et skills via EntityGraph ; l’équipement du soldat reste LAZY.',
      image: '/images/jpa/lazy-loading.svg',
      imageAlt: 'Une collection Personnel.missions reste fermée jusqu’à son premier accès dans la transaction.',
      imageCaption: 'Le proxy ne charge la collection qu’au moment du premier accès.'
    },
    {
      name: 'Le problème N+1',
      summary: '1 requête pour la liste + N requêtes pour ses relations = N+1. La latence augmente avec le volume.',
      title: 'Le coût caché d’un getter dans une boucle',
      explanation: 'Le problème n’est pas la relation elle-même, mais le moment où elle est lue. Une liste de 100 missions qui affiche le personnel affecté déclenche 101 requêtes. La correction consiste à joindre explicitement les relations utiles ou à compter en SQL via une projection.',
      code: `List<Mission> missions = repository.findAll(); // 1 requête

for (Mission mission : missions) {
    mission.getAssignedPersonnel().size(); // +1 par mission
}
// total : N + 1 requêtes

// Alternative : compter en SQL dans la projection
count(p) as assignedCount`,
      source: 'repository/MissionRepository.java',
      liveExample: 'findAllSummaries() calcule le nombre d’affectés avec count(p) et n’ouvre aucune collection LAZY.',
      image: '/images/jpa/n-plus-one.svg',
      imageAlt: 'Une requête de liste se ramifie en N requêtes supplémentaires, illustrant le problème N+1.',
      imageCaption: 'Une liste de N lignes ne doit pas déclencher N requêtes de relations.'
    },
    {
      name: 'EntityGraph & projections',
      summary: 'EntityGraph joint exactement les relations utiles à une requête ; les listes utilisent des projections.',
      title: 'Une requête par cas d’usage, pas une stratégie globale',
      explanation: 'La fiche détail a besoin de l’unité, de la base et des compétences : un EntityGraph les charge en une fois. La liste n’a besoin que de quelques colonnes : une projection évite de créer des entités et de charger leurs collections.',
      code: `@EntityGraph(attributePaths = {"unit", "unit.base", "skills"})
@Query("select p from Personnel p where p.id = :id")
Optional<Personnel> findDetailedById(Long id);

// Liste : projection, pas d’entité
List<UnitSummaryProjection> findAllSummaries();`,
      source: 'repository/PersonnelRepository.java · repository/UnitRepository.java',
      liveExample: 'Le détail personnel joint unit, unit.base et skills ; la liste des unités renvoie des compteurs.',
      image: '/images/jpa/entity-graph.svg',
      imageAlt: 'Un graphe d’entités sélectionne les relations utiles et les charge en une seule requête.',
      imageCaption: 'L’EntityGraph déclare ce que la requête doit ramener.'
    },
    {
      name: 'Héritage JOINED',
      summary: 'Les champs communs restent dans personnel ; soldats et officiers ont leur propre table.',
      title: 'Un modèle objet, plusieurs tables',
      explanation: 'JOINED évite une table unique remplie de NULL. La table personnel porte l’identité et la clé ; soldiers ajoute la spécialité, officers le niveau de commandement. Hibernate reconstruit la bonne sous-classe grâce au discriminant.',
      code: `@Entity
@Inheritance(strategy = InheritanceType.JOINED)
@DiscriminatorColumn(name = "personnel_type")
public abstract class Personnel { ... }

@Entity
@Table(name = "soldiers")
@DiscriminatorValue("SOLDAT")
public class Soldier extends Personnel { ... }`,
      source: 'domain/Personnel.java · domain/Soldier.java · domain/Officer.java',
      liveExample: 'Un seul repository Personnel renvoie soldats et officiers avec leur type réel.',
      image: '/images/jpa/joined-inheritance.svg',
      imageAlt: 'La table personnel partage son identifiant avec les tables soldiers et officers.',
      imageCaption: 'Chaque sous-classe garde ses colonnes propres, reliées par le même identifiant.'
    },
    {
      name: 'Verrouillage optimiste',
      summary: 'Un champ @Version détecte les mises à jour concurrentes : le second écrit reçoit un 409.',
      title: 'Deux utilisateurs, une seule version gagnante',
      explanation: 'Hibernate ajoute la version au WHERE de l’UPDATE. Si la ligne a changé depuis la lecture, aucune ligne n’est modifiée et une OptimisticLockException est levée. Le handler global la traduit en HTTP 409 plutôt que d’écraser silencieusement la première modification.',
      code: `@Version
private long version;

// UPDATE missions SET ..., version = 4
// WHERE id = 12 AND version = 3;

// Si 0 ligne modifiée → HTTP 409 Conflict`,
      source: 'domain/Mission.java · web/GlobalExceptionHandler.java',
      liveExample: 'Mission, Unit, Base et Personnel portent tous un champ version.',
      image: '/images/jpa/optimistic-lock.svg',
      imageAlt: 'Deux utilisateurs modifient la même ligne ; la première mise à jour réussit, la seconde reçoit un conflit 409.',
      imageCaption: 'La version empêche une mise à jour d’écraser silencieusement l’autre.'
    }
  ];

  readonly exceptionSteps: OopWalkthroughStep[] = [
    {
      label: 'La hiérarchie',
      title: 'Checked ou unchecked : deux contrats différents',
      explanation: 'Une exception vérifiée étend Exception : le compilateur impose de la gérer ou de la déclarer. Une exception non vérifiée étend RuntimeException : elle signale un usage invalide ou une règle métier, sans alourdir les signatures.',
      code: `Throwable
├─ Error
└─ Exception
   ├─ ReportGenerationException   // checked
   └─ RuntimeException            // unchecked
      ├─ ResourceNotFoundException
      ├─ DuplicateResourceException
      └─ BusinessRuleException`,
      result: 'La famille choisie détermine qui doit gérer l’échec : le compilateur ou le handler.'
    },
    {
      label: 'Unchecked',
      title: 'Les erreurs d’usage ne polluent pas les signatures',
      explanation: 'ResourceNotFoundException, DuplicateResourceException et BusinessRuleException étendent RuntimeException. Le service peut les lancer sans les déclarer ; le handler global les traduit en 404 ou 409.',
      code: `public class ResourceNotFoundException
        extends RuntimeException {

    public ResourceNotFoundException(String resource, Object id) {
        super(resource + " introuvable avec l'id " + id);
    }
}

// Aucun throws à déclarer :
throw new ResourceNotFoundException("Unité", unitId);`,
      result: 'Le code métier reste lisible ; le statut HTTP est décidé ailleurs.'
    },
    {
      label: 'Checked',
      title: 'Un échec attendu fait partie du contrat',
      explanation: 'Générer un rapport peut échouer pour une raison prévue : l’unité est vide. ReportGenerationException étend Exception, donc ReportService la déclare. L’appelant ne peut pas l’ignorer, et le handler la traduit en 422.',
      code: `public interface ReportService {
    String generateUnitReport(Long unitId)
            throws ReportGenerationException;
}

if (members.isEmpty()) {
    throw new ReportGenerationException(
            "Impossible de générer le rapport : l'unité "
                    + unit.getCode()
                    + " ne contient aucun personnel");
}`,
      result: 'Le compilateur oblige à traiter l’échec métier explicitement.'
    },
    {
      label: 'La réponse',
      title: 'Une exception devient un ApiError stable',
      explanation: 'Le handler global choisit le statut, construit un ApiError identique pour toutes les erreurs et journalise côté serveur. Le client reçoit un code, un message et, pour la validation, les erreurs champ par champ.',
      code: `@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessRuleException.class)
    ResponseEntity<ApiError> handleBusinessRule(
            BusinessRuleException ex,
            HttpServletRequest request) {
        return build(HttpStatus.CONFLICT,
                ex.getMessage(), request, Map.of());
    }
}`,
      result: 'Un seul format d’erreur : 400, 404, 409, 422 ou 500, jamais une stack trace.'
    }
  ];

  readonly exceptionDetails: ConceptDetail[] = [
    {
      name: 'Hiérarchie Throwable',
      summary: 'Checked et unchecked ne sont pas interchangeables : le compilateur ne les traite pas de la même façon.',
      title: 'Deux familles, deux contrats',
      explanation: 'Tout part de Throwable. Error signale un problème irrécupérable (mémoire, JVM) : on ne le capture pas pour continuer. Exception représente un échec vérifié, RuntimeException un échec non vérifié. Le choix dépend de la nature de l’échec, pas du goût du développeur.',
      code: `Throwable
├─ Error
└─ Exception
   ├─ ReportGenerationException   // checked
   └─ RuntimeException            // unchecked
      ├─ ResourceNotFoundException
      ├─ DuplicateResourceException
      └─ BusinessRuleException`,
      source: 'exception/*.java',
      liveExample: 'ReportGenerationException extends Exception ; ResourceNotFoundException extends RuntimeException.',
      image: '/images/exceptions/hierarchy.svg',
      imageAlt: 'L’arbre Throwable distingue Error, Exception vérifiée et RuntimeException non vérifiée.',
      imageCaption: 'La position dans la hiérarchie décide du comportement du compilateur.'
    },
    {
      name: 'Unchecked — 404 / 409',
      summary: 'Ressource absente, doublon ou règle métier violée : RuntimeException, sans throws dans les signatures.',
      title: 'Les erreurs d’usage ne polluent pas le contrat',
      explanation: 'Le service lance directement ResourceNotFoundException ; aucun throws n’apparaît dans l’interface. Le handler global la traduit en 404. DuplicateResourceException et BusinessRuleException suivent le même principe et produisent 409. Le code métier reste concentré sur la règle, pas sur la plomberie HTTP.',
      code: `public class ResourceNotFoundException
        extends RuntimeException {

    public ResourceNotFoundException(String resource, Object id) {
        super(resource + " introuvable avec l'id " + id);
    }
}

throw new ResourceNotFoundException("Unité", unitId);`,
      source: 'exception/ResourceNotFoundException.java · exception/BusinessRuleException.java',
      liveExample: 'ResourceNotFoundException → 404 ; DuplicateResourceException et BusinessRuleException → 409.',
      image: '/images/exceptions/unchecked.svg',
      imageAlt: 'Un service lance une ResourceNotFoundException non vérifiée, traduite en 404 par le handler.',
      imageCaption: 'L’erreur d’usage reste hors des signatures et devient un 404.'
    },
    {
      name: 'Checked — 422',
      summary: 'Un échec attendu fait partie du contrat : le compilateur oblige à le gérer ou à le déclarer.',
      title: 'Checked : l’appelant ne peut pas l’ignorer',
      explanation: 'ReportGenerationException étend Exception. ReportService déclare throws ; TextReportService la lance quand l’unité ne contient aucun personnel ; le contrôleur la déclare à son tour. Le handler la traduit en 422, car c’est un échec métier prévu, pas un bug serveur.',
      code: `public interface ReportService {
    String generateUnitReport(Long unitId)
            throws ReportGenerationException;
}

if (members.isEmpty()) {
    throw new ReportGenerationException(
            "Impossible de générer le rapport : l'unité "
                    + unit.getCode()
                    + " ne contient aucun personnel");
}`,
      source: 'exception/ReportGenerationException.java · service/ReportService.java · service/impl/TextReportService.java',
      liveExample: 'GET /api/reports/units/1 → 422 si l’unité n’a aucun personnel.',
      image: '/images/exceptions/checked.svg',
      imageAlt: 'Le contrat ReportService déclare une exception vérifiée que le service lance et que le handler traduit en 422.',
      imageCaption: 'La signature rend l’échec métier visible et obligatoire à traiter.'
    },
    {
      name: 'Handler global',
      summary: '@RestControllerAdvice traduit chaque exception en ApiError avec le bon statut HTTP.',
      title: 'Un seul endroit pour toutes les réponses d’erreur',
      explanation: 'Sans handler, chaque contrôleur répéterait des try/catch avec des formats différents. Ici, une seule classe associe un type d’exception à un statut, journalise et renvoie un ApiError stable. Un handler générique attrape les erreurs imprévues et répond 500 sans exposer la stack trace.',
      code: `@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    ResponseEntity<ApiError> handleNotFound(
            ResourceNotFoundException ex,
            HttpServletRequest request) {
        return build(HttpStatus.NOT_FOUND,
                ex.getMessage(), request, Map.of());
    }
}`,
      source: 'web/GlobalExceptionHandler.java',
      liveExample: '404, 409, 422, 500 : le front reçoit toujours le même ApiError.',
      image: '/images/exceptions/handler.svg',
      imageAlt: 'Plusieurs exceptions convergent vers le handler global qui produit une réponse ApiError unique.',
      imageCaption: 'Le handler centralise la traduction exception → HTTP.'
    },
    {
      name: 'Validation champ par champ',
      summary: 'MethodArgumentNotValidException produit une Map champ → message, directement exploitable par le formulaire Angular.',
      title: 'Une erreur de formulaire n’est pas une erreur serveur',
      explanation: '@Valid sur un @RequestBody déclenche la validation Bean Validation. Le handler collecte les FieldError dans une Map et renvoie 400 avec le détail par champ. Le front peut afficher chaque message sous l’input concerné. Les paramètres de méthode et les contraintes sont traités de la même manière.',
      code: `Map<String, String> fields = new LinkedHashMap<>();
for (FieldError error :
        ex.getBindingResult().getFieldErrors()) {
    fields.putIfAbsent(error.getField(),
            error.getDefaultMessage());
}
return build(HttpStatus.BAD_REQUEST,
        "Validation échouée", request, fields);`,
      source: 'web/GlobalExceptionHandler.java · dto/common/ApiError.java',
      liveExample: 'Le formulaire personnel affiche les erreurs de l’API champ par champ.',
      image: '/images/exceptions/validation.svg',
      imageAlt: 'Les erreurs de validation de plusieurs champs sont rassemblées dans une réponse 400 structurée.',
      imageCaption: 'Chaque champ invalide reçoit son message, sans casser le formulaire.'
    },
    {
      name: 'Bonnes pratiques',
      summary: 'Logger côté serveur, message sûr côté client, jamais de stack trace dans la réponse.',
      title: 'Une erreur utile pour le développeur, lisible pour l’utilisateur',
      explanation: 'La stack trace complète part dans les logs serveur au niveau ERROR. La réponse HTTP ne contient qu’un message compréhensible et un ApiError stable. On ne révèle ni SQL, ni nom de classe, ni existence d’un compte : un échec de login répond toujours « identifiants invalides ».',
      code: `log.error("Erreur inattendue sur {} {}",
        request.getMethod(), request.getRequestURI(), ex);

return build(HttpStatus.INTERNAL_SERVER_ERROR,
        "Une erreur inattendue est survenue",
        request, Map.of());`,
      source: 'web/GlobalExceptionHandler.java',
      liveExample: 'Stack trace dans les logs, JSON minimal dans la réponse HTTP.',
      image: '/images/exceptions/best-practices.svg',
      imageAlt: 'La stack trace reste dans les logs serveur tandis que le client reçoit un message générique et sûr.',
      imageCaption: 'Les détails techniques restent côté serveur.'
    }
  ];

  readonly securitySteps: OopWalkthroughStep[] = [
    {
      label: 'Le login',
      title: 'Vérifier le mot de passe avant de signer',
      explanation: 'AuthController reçoit un DTO validé et délègue à AuthService. AuthenticationManager interroge AppUserDetailsService, qui charge le compte, puis BCrypt compare la saisie au hash stocké. Ce n’est qu’après succès que JwtTokenService signe le jeton. Un échec lève AuthenticationException et le handler répond 401.',
      code: `@PostMapping("/login")
public AuthResponse login(
        @Valid @RequestBody LoginRequest request) {
    return service.login(request);
}

// AuthServiceImpl
Authentication authentication = authenticationManager.authenticate(
        UsernamePasswordAuthenticationToken.unauthenticated(
                request.username().trim(), request.password()));`,
      result: 'Le mot de passe en clair ne quitte jamais la requête et n’est jamais stocké.'
    },
    {
      label: 'Le jeton',
      title: 'Un JWT signé, pas chiffré',
      explanation: 'Trois segments Base64URL : header.payload.signature. Le payload est lisible par tous : on n’y met que sub, iss, exp, jti, name et roles. La signature HMAC-SHA256, calculée avec un secret serveur de 256 bits, prouve que le contenu n’a pas été modifié.',
      code: `JwtClaimsSet claims = JwtClaimsSet.builder()
        .issuer(properties.issuer())
        .subject(account.getUsername())
        .issuedAt(issuedAt)
        .expiresAt(expiresAt)        // PT8H
        .id(tokenId)                 // jti
        .claim("name", account.getDisplayName())
        .claim("roles", List.of("ROLE_" + account.getRole()))
        .build();`,
      result: 'Lisible ne veut pas dire modifiable : toute altération casse la signature.'
    },
    {
      label: 'La requête',
      title: 'Chaque appel repasse par le filtre',
      explanation: 'Le filtre OAuth2 lit Authorization: Bearer, puis le JwtDecoder vérifie signature, expiration et émetteur. RevokedTokenValidator refuse un jti blacklisté. Le converter transforme la revendication roles en autorités Spring. Seul POST /api/auth/login est public.',
      code: `http
  .csrf(AbstractHttpConfigurer::disable)
  .sessionManagement(s ->
      s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
  .authorizeHttpRequests(auth -> auth
      .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
      .requestMatchers("/api/**").authenticated())
  .oauth2ResourceServer(o -> o.jwt(
      jwt -> jwt.jwtAuthenticationConverter(converter)));`,
      result: 'Pas de session serveur : le jeton doit être valide à chaque appel.'
    },
    {
      label: 'Le logout',
      title: 'Révoquer un jeton qui reste techniquement valide',
      explanation: 'Un JWT signé ne peut pas être « oublié ». Le logout mémorise son jti avec sa date d’expiration ; RevokedTokenValidator le refuse ensuite, même rejoué. Le front supprime aussi cc.session. En production, la liste serait partagée entre instances.',
      code: `@PostMapping("/logout")
@ResponseStatus(HttpStatus.NO_CONTENT)
public void logout(@AuthenticationPrincipal Jwt jwt) {
    if (jwt != null) {
        service.logout(jwt.getId(), jwt.getExpiresAt());
    }
}

// TokenBlacklistService
revoked.put(tokenId, expiresAt);`,
      result: 'Déconnexion immédiate, sans base de sessions : seulement une liste de jti révoqués.'
    }
  ];

  readonly securityDetails: ConceptDetail[] = [
    {
      name: 'Login & BCrypt',
      summary: 'POST /api/auth/login charge le compte, compare le hash BCrypt, puis signe un JWT.',
      title: 'Vérifier le mot de passe, puis signer',
      explanation: 'AuthController reçoit un DTO validé et délègue à AuthService. AuthenticationManager interroge AppUserDetailsService, qui traduit UserAccount en UserDetails ; BCryptPasswordEncoder compare ensuite la saisie au hash stocké. Ce n’est qu’après succès que JwtTokenService signe le jeton. Un échec lève AuthenticationException et le handler répond 401, sans préciser si l’utilisateur existe.',
      code: `@PostMapping("/login")
public AuthResponse login(
        @Valid @RequestBody LoginRequest request) {
    return service.login(request);
}

// AuthServiceImpl
Authentication authentication = authenticationManager.authenticate(
        UsernamePasswordAuthenticationToken.unauthenticated(
                request.username().trim(),
                request.password()));`,
      source: 'web/AuthController.java · service/impl/AuthServiceImpl.java · security/AppUserDetailsService.java',
      liveExample: 'Les comptes admin et officier sont créés au démarrage avec un hash BCrypt, jamais le mot de passe en clair.',
      image: '/images/security/login.svg',
      imageAlt: 'Diagramme de séquence du login entre Angular, AuthController et AuthenticationManager avec BCrypt.',
      imageCaption: 'La vérification BCrypt précède la signature du jeton.'
    },
    {
      name: 'Anatomie du JWT',
      summary: 'header.payload.signature : le payload est lisible en Base64URL, la signature HMAC garantit l’intégrité.',
      title: 'Signé, donc infalsifiable — pas chiffré',
      explanation: 'Un JWT n’est pas chiffré : n’importe qui peut décoder le payload et lire sub, iss, exp, jti, name et roles. La signature HMAC-SHA256, calculée avec un secret serveur de 256 bits, prouve que le contenu n’a pas été modifié. On n’y met donc jamais de secret ni de donnée sensible. Le jti identifie le jeton pour pouvoir le révoquer.',
      code: `JwtClaimsSet claims = JwtClaimsSet.builder()
        .issuer(properties.issuer())
        .subject(account.getUsername())
        .issuedAt(issuedAt)
        .expiresAt(expiresAt)        // PT8H
        .id(tokenId)                 // jti
        .claim("name", account.getDisplayName())
        .claim("roles", List.of("ROLE_" + account.getRole()))
        .build();`,
      source: 'security/JwtTokenService.java · security/JwtProperties.java',
      liveExample: 'exp = 8 h, jti = UUID aléatoire, roles = ["ROLE_ADMIN"] ou ["ROLE_OFFICIER"].',
      image: '/images/security/jwt-structure.svg',
      imageAlt: 'Un jeton découpé en header, payload et signature, avec le payload lisible en Base64URL.',
      imageCaption: 'Le payload se lit, mais toute modification casse la signature.'
    },
    {
      name: 'Requête protégée',
      summary: 'Chaque appel repasse par le filtre OAuth2 : signature, expiration, émetteur et jti révoqué.',
      title: 'Le filtre valide avant le contrôleur',
      explanation: 'Le filtre OAuth2 lit Authorization: Bearer, puis le JwtDecoder vérifie la signature HS256, l’expiration et l’émetteur. RevokedTokenValidator y ajoute le refus des jti blacklistés. Le converter transforme la revendication roles en autorités Spring. Un jeton absent ou invalide produit 401 avec un ApiError ; le contrôleur ne voit jamais une requête non authentifiée.',
      code: `http
  .csrf(AbstractHttpConfigurer::disable)
  .sessionManagement(s ->
      s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
  .authorizeHttpRequests(auth -> auth
      .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
      .requestMatchers("/api/**").authenticated())
  .oauth2ResourceServer(o -> o.jwt(
      jwt -> jwt.jwtAuthenticationConverter(converter)));`,
      source: 'security/SecurityConfig.java · security/RevokedTokenValidator.java · security/RestAuthenticationEntryPoint.java',
      liveExample: 'GET /api/auth/me sans jeton → 401 ; avec le jeton courant → 200 et le profil.',
      image: '/images/security/protected-request.svg',
      imageAlt: 'Diagramme de séquence : Angular envoie un Bearer, le filtre JWT valide puis transmet au contrôleur.',
      imageCaption: 'Aucune session : le jeton est vérifié à chaque requête.'
    },
    {
      name: 'Rôles & 403',
      summary: 'La revendication roles devient une autorité Spring ; un rôle insuffisant répond 403, pas 401.',
      title: 'Authentifié ne veut pas dire autorisé',
      explanation: 'JwtAuthenticationConverter lit la liste roles et crée des SimpleGrantedAuthority. @EnableMethodSecurity permet ensuite des règles comme @PreAuthorize("hasRole(\'ADMIN\')"). Un jeton valide mais un rôle insuffisant déclenchent RestAccessDeniedHandler, qui répond 403. Le 401 reste réservé à l’absence de jeton valide. Aujourd’hui toutes les routes /api/** exigent seulement d’être authentifié ; le socle de rôles est prêt pour affiner.',
      code: `converter.setJwtGrantedAuthoritiesConverter(jwt -> {
    List<String> roles = jwt.getClaimAsStringList("roles");
    return roles.stream()
            .map(SimpleGrantedAuthority::new)
            .map(GrantedAuthority.class::cast)
            .toList();
});

@PreAuthorize("hasRole('ADMIN')")
public void actionReservee() { ... }`,
      source: 'security/SecurityConfig.java · security/RestAccessDeniedHandler.java · security/Role.java',
      liveExample: 'ADMIN → ROLE_ADMIN ; OFFICIER → ROLE_OFFICIER. 401 = jeton, 403 = rôle.',
      image: '/images/security/roles.svg',
      imageAlt: 'Le rôle du JWT devient une autorité Spring, puis une règle d’autorisation répond 200 ou 403.',
      imageCaption: 'Le rôle est lu dans le jeton, pas dans une session.'
    },
    {
      name: 'Logout & révocation',
      summary: 'Le jti est blacklisté jusqu’à exp ; le front supprime aussi cc.session.',
      title: 'Un JWT ne s’oublie pas : on le révoque',
      explanation: 'Un jeton signé reste valide jusqu’à expiration, même après un logout. AuthController récupère le jti et sa date d’expiration, puis TokenBlacklistService les mémorise. Le validateur refuse ensuite ce jeton, même rejoué. Le front efface cc.session du localStorage. La liste est locale au processus : en production, elle serait partagée via Redis ou une base.',
      code: `@PostMapping("/logout")
@ResponseStatus(HttpStatus.NO_CONTENT)
public void logout(@AuthenticationPrincipal Jwt jwt) {
    if (jwt != null) {
        service.logout(jwt.getId(), jwt.getExpiresAt());
    }
}

// TokenBlacklistService
revoked.put(tokenId, expiresAt);`,
      source: 'web/AuthController.java · security/TokenBlacklistService.java · security/RevokedTokenValidator.java',
      liveExample: 'Après logout, rejouer le même Bearer → 401, même si exp n’est pas atteint.',
      image: '/images/security/logout.svg',
      imageAlt: 'Diagramme de séquence du logout : révocation du jti puis nettoyage de la session locale.',
      imageCaption: 'Une déconnexion immédiate sans base de sessions.'
    },
    {
      name: 'Angular : intercepteur & guards',
      summary: 'Le jeton est ajouté automatiquement ; un 401 nettoie la session ; les guards protègent les routes.',
      title: 'Un seul endroit pour l’en-tête Authorization',
      explanation: 'authInterceptor lit le signal token et clone la requête avec Authorization: Bearer. Il ignore le login, sinon la requête de connexion partirait avec un ancien jeton. Sur un 401 hors login, il vide la session et redirige vers /login?expired=1. authGuard vérifie isAuthenticated() et mémorise returnUrl ; guestGuard empêche un utilisateur connecté de revenir sur le login.',
      code: `export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const isLogin = req.url.includes('/api/auth/login');

  const authenticatedRequest = token && !isLogin
    ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } })
    : req;

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isLogin) {
        auth.clear();
        router.navigate(['/login'], { queryParams: { expired: '1' } });
      }
      return throwError(() => error);
    })
  );
};`,
      source: 'core/http/auth.interceptor.ts · core/guards/auth.guard.ts · core/services/auth.service.ts',
      liveExample: 'Session dans localStorage cc.session ; 401 → /login?expired=1 ; guard → returnUrl.',
      image: '/images/security/angular-auth.svg',
      imageAlt: 'Flux Angular du login et de la session locale, de l’intercepteur Bearer et des guards.',
      imageCaption: 'Le composant ne touche jamais l’en-tête Authorization.'
    }
  ];

  readonly structureSteps: OopWalkthroughStep[] = [
    {
      label: 'Le besoin',
      title: 'Choisir selon l’opération la plus fréquente',
      explanation: 'Il n’existe pas de « meilleure collection ». ArrayList est le choix par défaut quand on lit beaucoup et qu’on ajoute surtout en fin. LinkedList ne devient intéressant que si l’on ajoute ou retire aux extrémités. La question à se poser : quelle opération vais-je répéter le plus souvent ?',
      code: `// ArrayList : le choix par défaut
List<String> names = new ArrayList<>();
roster.forEach(p -> names.add(p.fullName()));

// LinkedList : ajout/retrait aux extrémités
LinkedList<String> patrol = new LinkedList<>();
roster.stream().limit(5)
      .forEach(p -> patrol.addLast(p.fullName()));
patrol.addFirst("Sentinelle de garde");`,
      result: 'La structure se choisit par usage, pas par habitude.'
    },
    {
      label: 'Index & clé',
      title: 'Deux façons d’accéder à une donnée',
      explanation: 'ArrayList calcule la case à partir de l’index : get(3) est immédiat en O(1). HashMap calcule un bucket à partir du hashCode de la clé, puis equals retrouve l’entrée : get("MIL-0003") reste O(1) en moyenne. Dans les deux cas, on évite de parcourir toute la collection.',
      code: `// Accès par index
String premier = names.get(0);       // O(1)

// Accès par clé
Map<String, Personnel> byMatricule = new HashMap<>();
roster.forEach(p ->
        byMatricule.put(p.getMatricule(), p));

Personnel cible = byMatricule.get("MIL-0003"); // O(1) moy.`,
      result: 'Index pour une liste, clé pour une table : aucun parcours complet.'
    },
    {
      label: 'Ordre & unicité',
      title: 'Un Set filtre les doublons, un TreeMap trie',
      explanation: 'HashSet utilise hashCode puis equals pour refuser un doublon, mais ne promet aucun ordre. LinkedHashSet ajoute une liste chaînée interne : les éléments restent uniques et ressortent dans l’ordre de saisie. TreeMap, lui, maintient ses clés triées dans un arbre rouge-noir : O(log n) au lieu de O(1), mais un parcours toujours ordonné.',
      code: `Set<String> uniqueSkills = new HashSet<>();
roster.forEach(p -> uniqueSkills.addAll(p.getSkills()));
uniqueSkills.add("Tir de précision"); // doublon ignoré

Set<String> orderedSkills = new LinkedHashSet<>();
roster.forEach(p -> orderedSkills.addAll(p.getSkills()));

Map<String, Long> byRank = new TreeMap<>();
rankCounts.forEach((rank, count) ->
        byRank.put(rank.label(), count));`,
      result: 'HashSet pour l’unicité, LinkedHashSet pour l’ordre, TreeMap pour le tri.'
    },
    {
      label: 'Files & priorité',
      title: 'Traiter dans l’ordre d’arrivée… ou de priorité',
      explanation: 'ArrayDeque est un tableau circulaire : ajouter ou retirer en tête et en queue coûte O(1), ce qui en fait la file FIFO idéale. PriorityQueue est un tas binaire : chaque insertion remonte l’élément en O(log n) et poll() sort toujours la priorité la plus forte, sans trier toute la collection.',
      code: `Deque<String> queue = new ArrayDeque<>();
missions.stream().limit(5)
        .forEach(m -> queue.addLast(m.getCode()));
String suivante = queue.pollFirst();   // FIFO, O(1)

PriorityQueue<Mission> priority = new PriorityQueue<>(
        Comparator.comparingInt(
                (Mission m) -> m.getPriority().weight()).reversed());
priority.addAll(missions);
Mission critique = priority.poll();    // O(log n)`,
      result: 'ArrayDeque pour une file, PriorityQueue pour un ordre de priorité.'
    }
  ];

  readonly hierarchy = {
    title: 'La hiérarchie des collections Java',
    summary: 'Un seul schéma pour situer chaque structure : Collection d’un côté, Map de l’autre, puis les interfaces et les classes concrètes.',
    principle: 'Le framework se lit comme deux arbres séparés. À gauche, Collection décrit une suite d’éléments et se divise en List, Queue et Set. À droite, Map décrit des paires clé → valeur : ce n’est pas une collection d’éléments, d’où une racine distincte. Les nœuds rouges sont des contrats, les violets des classes que l’on instancie.',
    points: [
      {
        label: 'List',
        text: 'Ordonnée, doublons autorisés, accès par index : ArrayList, LinkedList, et les historiques Vector et Stack.'
      },
      {
        label: 'Queue / Deque',
        text: 'Pensée pour l’ordre de traitement : PriorityQueue pour la priorité, Deque → ArrayDeque pour les deux extrémités.'
      },
      {
        label: 'Set',
        text: 'Unicité sans index : HashSet, LinkedHashSet, puis SortedSet → TreeSet pour l’ordre trié.'
      },
      {
        label: 'Map / SortedMap',
        text: 'Clé unique → valeur : HashMap, LinkedHashMap, Hashtable, et SortedMap → TreeMap pour le tri des clés.'
      }
    ],
    code: `Collection (éléments)
├─ List  → ArrayList · LinkedList
├─ Queue → PriorityQueue · Deque → ArrayDeque
└─ Set   → HashSet · LinkedHashSet
          SortedSet → TreeSet

Map (clé → valeur, n’hérite pas de Collection)
├─ HashMap · LinkedHashMap · Hashtable
└─ SortedMap → TreeMap`,
    liveExample: 'Les huit cartes de cet écran sont les classes réellement construites par DemoServiceImpl : ArrayList, LinkedList, HashSet, LinkedHashSet, HashMap, TreeMap, ArrayDeque et PriorityQueue.',
    image: '/images/structures/java-collections-hierarchy.jpeg',
    imageAlt: 'Hiérarchie du Java Collections Framework : Iterable, Collection, List, Queue, Set d’un côté ; Map et SortedMap de l’autre.',
    imageCaption: 'Deux racines : Collection pour les éléments, Map pour les associations clé → valeur.'
  };

  readonly structureDetails: StructureDetail[] = [
    {
      name: 'ArrayList',
      family: 'Liste',
      complexity: 'Accès index O(1) · recherche O(n) · ajout en fin O(1) amorti',
      summary: 'Un tableau redimensionnable : accès par index immédiat, recherche linéaire.',
      title: 'La liste par défaut, adossée à un tableau contigu',
      explanation: 'ArrayList stocke les références dans un tableau contigu. get(i) calcule directement l’adresse de la case : O(1). En revanche contains(v) ou indexOf(v) parcourent les éléments un par un : O(n). L’ajout en fin est O(1) amorti ; quand le tableau est plein, il est recopié dans un tableau plus grand, ce qui coûte O(n) ponctuellement. Insérer ou supprimer au milieu décale les éléments suivants.',
      code: `List<String> names = new ArrayList<>();
roster.forEach(p -> names.add(p.fullName()));

String premier = names.get(0);   // O(1)
boolean present = names.contains("Jean Dupont"); // O(n)`,
      source: 'service/impl/DemoServiceImpl.java · java.util.ArrayList',
      liveExample: 'La démo remplit une ArrayList avec les noms du roster pour l’affichage paginé.',
      image: '/images/structures/arraylist.svg',
      imageAlt: 'Tableau contigu avec accès direct get(3) en O(1) et recherche linéaire en O(n).',
      imageCaption: 'L’index calcule la case ; la recherche doit parcourir le tableau.'
    },
    {
      name: 'LinkedList',
      family: 'Liste chaînée',
      complexity: 'Ajout/retrait aux extrémités O(1) · accès index O(n)',
      summary: 'Des nœuds reliés entre eux : rapide aux extrémités, lent au milieu.',
      title: 'Chaque nœud connaît le précédent et le suivant',
      explanation: 'LinkedList ne stocke pas les éléments côte à côte : chaque nœud contient la valeur, un lien vers le suivant et un lien vers le précédent. addFirst et addLast sont donc O(1), car il suffit de réarranger quelques liens. Mais get(i) doit partir de la tête ou de la queue et suivre les liens : O(n). En pratique, on la réserve aux files et aux piles ; ArrayDeque est généralement préféré.',
      code: `LinkedList<String> patrol = new LinkedList<>();
roster.stream().limit(5)
      .forEach(p -> patrol.addLast(p.fullName()));
patrol.addFirst("Sentinelle de garde");

String chef = patrol.getFirst(); // O(1)
String milieu = patrol.get(3);    // O(n)`,
      source: 'service/impl/DemoServiceImpl.java · java.util.LinkedList',
      liveExample: 'La patrouille est construite en ajoutant une sentinelle en tête et le reste en queue.',
      image: '/images/structures/linkedlist.svg',
      imageAlt: 'Nœuds chaînés avec flèches next et prev, parcours animé jusqu’à get(3).',
      imageCaption: 'Les extrémités sont immédiates ; le milieu impose un parcours.'
    },
    {
      name: 'HashSet',
      family: 'Ensemble',
      complexity: 'Ajout/contains O(1) en moyenne · pas d’ordre',
      summary: 'Un ensemble sans doublon : hashCode place, equals vérifie.',
      title: 'L’unicité obtenue par hachage',
      explanation: 'HashSet range chaque élément dans un bucket choisi par hashCode. Ajouter un doublon recalcule le même bucket, puis equals confirme que l’élément existe déjà : l’ajout est ignoré. contains est donc O(1) en moyenne. En contrepartie, il n’y a ni index ni ordre garanti : impossible de demander « le 3e élément ». Si deux éléments tombent dans le même bucket, la recherche dégénère localement en O(n).',
      code: `Set<String> uniqueSkills = new HashSet<>();
for (Personnel person : roster) {
    uniqueSkills.addAll(person.getSkills());
}
uniqueSkills.add("Tir de précision"); // doublon ignoré
uniqueSkills.add("Tir de précision");

boolean connu = uniqueSkills.contains("Radio"); // O(1) moy.`,
      source: 'service/impl/DemoServiceImpl.java · java.util.HashSet',
      liveExample: 'Les compétences de tout le roster sont fusionnées : chaque doublon disparaît.',
      image: '/images/structures/hashset.svg',
      imageAlt: 'Deux ajouts identiques convergent vers le même bucket, le second est rejeté par equals.',
      imageCaption: 'hashCode trie, equals vérifie : le doublon n’entre pas deux fois.'
    },
    {
      name: 'LinkedHashSet',
      family: 'Ensemble ordonné',
      complexity: 'Ajout/contains O(1) en moyenne · ordre d’insertion conservé',
      summary: 'Les mêmes garanties que HashSet, plus un ordre d’insertion stable.',
      title: 'Un HashSet doublé d’une liste d’insertion',
      explanation: 'LinkedHashSet utilise la même table de hachage que HashSet pour l’unicité, mais chaque entrée est aussi reliée à la précédente et à la suivante dans l’ordre d’insertion. L’itération suit donc toujours l’ordre de saisie, ce qui rend l’affichage reproductible. Le coût reste O(1) en moyenne pour add et contains, au prix d’un peu de mémoire supplémentaire pour les liens.',
      code: `Set<String> orderedSkills = new LinkedHashSet<>();
for (Personnel person : roster) {
    orderedSkills.addAll(person.getSkills());
}

// L’itération suit l’ordre d’insertion
for (String skill : orderedSkills) {
    System.out.println(skill);
}`,
      source: 'service/impl/DemoServiceImpl.java · java.util.LinkedHashSet',
      liveExample: 'La démo affiche les compétences uniques dans l’ordre où elles ont été rencontrées.',
      image: '/images/structures/linkedhashset.svg',
      imageAlt: 'Table de hachage pour l’unicité et liste chaînée maintenant l’ordre d’insertion.',
      imageCaption: 'Même vitesse que HashSet, mais l’ordre d’affichage est stable.'
    },
    {
      name: 'HashMap',
      family: 'Table associative',
      complexity: 'get/put O(1) en moyenne · clés uniques',
      summary: 'Une valeur pour chaque clé unique, retrouvée par hashCode puis equals.',
      title: 'La recherche par clé, sans parcourir la collection',
      explanation: 'HashMap associe une clé à une valeur. put calcule le hashCode de la clé, choisit un bucket, puis compare avec equals pour remplacer une éventuelle valeur existante. get refait le même chemin : O(1) en moyenne. Les clés doivent être immuables ou du moins ne pas changer de hashCode après insertion. Une collision dégrade localement la recherche, et rien ne garantit l’ordre des clés.',
      code: `Map<String, Personnel> byMatricule = new HashMap<>();
roster.forEach(p ->
        byMatricule.put(p.getMatricule(), p));

Personnel cible = byMatricule.get("MIL-0003");
boolean connu = byMatricule.containsKey("MIL-9999");`,
      source: 'service/impl/DemoServiceImpl.java · java.util.HashMap',
      liveExample: 'Le matricule sert de clé pour retrouver immédiatement un militaire.',
      image: '/images/structures/hashmap.svg',
      imageAlt: 'La clé MIL-0003 passe par hashCode, puis equals, pour trouver la valeur dans le bon bucket.',
      imageCaption: 'Le hachage saute directement à la bonne case.'
    },
    {
      name: 'TreeMap',
      family: 'Table triée',
      complexity: 'get/put/contains O(log n) · clés triées',
      summary: 'Un arbre rouge-noir qui garde les clés triées en permanence.',
      title: 'Le prix du tri : O(log n) au lieu de O(1)',
      explanation: 'TreeMap stocke ses entrées dans un arbre rouge-noir équilibré. Chaque recherche, insertion ou suppression descend l’arbre en comparant la clé : O(log n). En échange, l’itération est toujours triée, firstKey et lastKey sont immédiats, et les vues headMap/tailMap fonctionnent. On le choisit quand l’ordre des clés fait partie du besoin, par exemple un rapport par grade.',
      code: `Map<Rank, Long> counts = new HashMap<>();
roster.forEach(p ->
        counts.merge(p.getRank(), 1L, Long::sum));

Map<String, Long> byRank = new TreeMap<>();
counts.forEach((rank, count) ->
        byRank.put(rank.label(), count));

// Parcours trié par libellé de grade
byRank.forEach((grade, n) -> ...);`,
      source: 'service/impl/DemoServiceImpl.java · java.util.TreeMap',
      liveExample: 'Les effectifs par grade sortent dans l’ordre alphabétique des libellés.',
      image: '/images/structures/treemap.svg',
      imageAlt: 'Arbre rouge-noir trié, avec un parcours de recherche en O(log n).',
      imageCaption: 'Trié en permanence, donc plus lent qu’une HashMap.'
    },
    {
      name: 'ArrayDeque',
      family: 'File / pile',
      complexity: 'Ajout/retrait aux deux extrémités O(1) · pas d’accès aléatoire',
      summary: 'Un tableau circulaire idéal pour une file FIFO ou une pile LIFO.',
      title: 'Deux extrémités rapides, sans recopier le tableau',
      explanation: 'ArrayDeque utilise un tableau circulaire avec deux index, head et tail. Ajouter ou retirer en tête comme en queue revient à déplacer un index : O(1), sans recopier les autres cases. C’est la structure recommandée pour une file FIFO (addLast + pollFirst) ou une pile (push + pop). Elle n’offre pas d’accès par index arbitraire comme une List.',
      code: `Deque<String> queue = new ArrayDeque<>();
missions.stream().limit(5)
        .forEach(m -> queue.addLast(m.getCode()));

String suivante = queue.pollFirst(); // FIFO, O(1)
queue.addFirst("URGENT");            // O(1)`,
      source: 'service/impl/DemoServiceImpl.java · java.util.ArrayDeque',
      liveExample: 'Les cinq premières missions forment une file d’attente traitée dans l’ordre d’arrivée.',
      image: '/images/structures/arraydeque.svg',
      imageAlt: 'Tableau circulaire avec head et tail, ajout en queue et retrait en tête en O(1).',
      imageCaption: 'La file avance sans déplacer les autres cases.'
    },
    {
      name: 'PriorityQueue',
      family: 'File de priorité',
      complexity: 'Insertion O(log n) · extraction du min/max O(log n)',
      summary: 'Un tas binaire : la priorité la plus forte sort en premier.',
      title: 'Le plus critique en racine, sans trier toute la collection',
      explanation: 'PriorityQueue est un tas binaire : chaque élément est comparé à son parent. À l’insertion, l’élément remonte tant que sa priorité est plus forte (sift-up). poll() retire la racine, place le dernier élément à sa place, puis le fait redescendre (sift-down). Les deux opérations coûtent O(log n), et peek() lit la racine en O(1). L’itération, elle, ne suit pas l’ordre de priorité.',
      code: `PriorityQueue<Mission> queue = new PriorityQueue<>(
        Comparator.comparingInt(
                (Mission m) -> m.getPriority().weight())
            .reversed()
            .thenComparing(Mission::getCode));

queue.addAll(missions);

Mission critique = queue.poll(); // O(log n)
Mission prochaine = queue.peek(); // O(1)`,
      source: 'service/impl/DemoServiceImpl.java · java.util.PriorityQueue',
      liveExample: 'Les missions sortent de la plus critique à la moins critique, sans tri complet.',
      image: '/images/structures/priorityqueue.svg',
      imageAlt: 'Tas binaire où une mission critique remonte en racine lors d’un sift-up.',
      imageCaption: 'La racine porte toujours la priorité la plus forte.'
    }
  ];

  readonly angularSteps: OopWalkthroughStep[] = [
    {
      label: 'La route',
      title: 'Télécharger l’écran seulement à la navigation',
      explanation: 'app.routes.ts associe une URL à un chargement dynamique. loadComponent renvoie une promesse d’import : le bundle du composant n’est téléchargé qu’à la première visite, puis mis en cache. authGuard s’exécute avant, donc un visiteur sans jeton ne télécharge même pas l’écran.',
      code: `{
  path: 'concepts',
  canActivate: [authGuard],
  loadComponent: () =>
    import('./features/concepts/concepts.component')
      .then(m => m.ConceptsComponent)
}

// Bundle initial : shell + styles.
// concepts.component.js arrive plus tard.`,
      result: 'Le premier chargement reste léger ; chaque écran paie son code à l’usage.'
    },
    {
      label: 'Le composant',
      title: 'Un composant standalone déclare ses propres imports',
      explanation: 'Pas de NgModule : la décoration @Component porte standalone: true et la liste imports. Le composant déclare KeyValuePipe, injecte ses dépendances avec inject() et reste autonome. Le routeur peut le charger seul, sans conteneur intermédiaire.',
      code: `@Component({
  selector: 'app-concepts',
  standalone: true,
  imports: [KeyValuePipe],
  templateUrl: './concepts.component.html',
  styleUrl: './concepts.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConceptsComponent {
  private readonly demoApi = inject(DemoService);
}`,
      result: 'Les dépendances du template sont visibles dans le composant lui-même.'
    },
    {
      label: 'L’état',
      title: 'Un signal source, des valeurs dérivées mémoïsées',
      explanation: 'Un signal stocke une valeur et prévient ses consommateurs quand elle change. computed en dérive une valeur recalculée seulement si ses sources changent. Avec OnPush, Angular ne vérifie que les vues qui lisent ces signaux, pas tout l’arbre de composants.',
      code: `readonly structures = signal<StructureDemo | null>(null);
readonly structureCount = computed(() =>
  this.structures()?.structures.length ?? 0);

// Le template lit structureCount() :
// la vue se met à jour quand structures change,
// sans parcours global de l'application.`,
      result: 'Une valeur réactive synchrone, lue directement dans le template.'
    },
    {
      label: 'Le réseau',
      title: 'Deux fonctions interceptent chaque appel HTTP',
      explanation: 'provideHttpClient enregistre les intercepteurs dans l’ordre. authInterceptor lit le jeton dans le signal et clone la requête avec Authorization: Bearer, sauf pour le login. errorInterceptor attrape ensuite les erreurs, extrait l’ApiError du backend et affiche un toast. Un 401 hors login vide la session et redirige vers /login?expired=1.',
      code: `provideHttpClient(withInterceptors([
  authInterceptor,   // Authorization: Bearer <jwt>
  errorInterceptor   // ApiError -> toast lisible
]));

// authInterceptor : 401 hors login
//   auth.clear() puis /login?expired=1`,
      result: 'Aucun composant ne répète l’en-tête ni la gestion d’erreur.'
    }
  ];

  readonly angularDetails: ConceptDetail[] = [
    {
      name: 'Standalone & lazy loading',
      summary: 'Chaque écran est un composant standalone chargé par loadComponent, derrière un guard.',
      title: 'Un écran, un chunk, un guard',
      explanation: 'Pas de NgModule : le routeur importe dynamiquement le composant au moment de la navigation. Le chunk correspondant n’est pas dans le bundle initial. authGuard vérifie le jeton avant de charger quoi que ce soit, et guestGuard empêche un utilisateur connecté de revenir au login. Le résultat : un démarrage rapide et des écrans indépendants.',
      code: `{
  path: 'personnel',
  canActivate: [authGuard],
  loadComponent: () =>
    import('./features/personnel/personnel.component')
      .then(m => m.PersonnelComponent)
}

// Aucun tableau declarations : le composant
// se charge et déclare lui-même ses imports.`,
      source: 'app.routes.ts · core/guards/auth.guard.ts',
      liveExample: 'Les six écrans applicatifs sont lazy ; le bundle initial ne contient que le shell, les styles et la configuration.',
      image: '/images/angular/standalone-lazy.svg',
      imageAlt: 'La route lazy importe le chunk du composant standalone seulement à la navigation, le bundle initial restant léger.',
      imageCaption: 'Le code de l’écran arrive à la première visite, pas au démarrage.'
    },
    {
      name: 'Signals & computed',
      summary: 'signal() stocke l’état, computed() le dérive, OnPush limite les vérifications aux vues concernées.',
      title: 'Une réactivité ciblée, sans zone globale',
      explanation: 'Un signal est une valeur réactive synchrone. computed() mémorise un calcul et ne le refait que si un signal lu change. Dans le template, on appelle le signal avec des parenthèses. Avec ChangeDetectionStrategy.OnPush, Angular ne vérifie un composant que sur changement d’entrée, événement local ou notification d’un signal consommé : le reste de l’arbre est ignoré.',
      code: `private readonly sessionSignal =
  signal<AuthSession | null>(this.readStoredSession());

readonly session = this.sessionSignal.asReadonly();
readonly user = computed(() =>
  this.sessionSignal()?.user ?? null);

// template : {{ user()?.displayName }}
// lecture explicite, dépendance traçable.`,
      source: 'core/services/auth.service.ts · features/concepts/concepts.component.ts',
      liveExample: 'AuthService expose session, user et isAuthenticated en signaux ; les guards et le shell réagissent immédiatement au login/logout.',
      image: '/images/angular/signals.svg',
      imageAlt: 'Un signal roster notifie un computed puis le template du composant OnPush ; les autres composants ne sont pas parcourus.',
      imageCaption: 'La mise à jour part du signal, pas d’une vérification globale.'
    },
    {
      name: 'Control flow intégré',
      summary: '@if, @for et @empty remplacent *ngIf / *ngFor sans importer CommonModule.',
      title: 'Le cas exprimé dans le template',
      explanation: 'Angular 19 fournit les blocs de contrôle directement dans le template. @if gère les alternatives, @for impose un track pour une réconciliation stable, @empty couvre la liste vide. Plus besoin d’importer CommonModule pour ces directives, et la syntaxe rend les branches explicites sans conteneur HTML parasite.',
      code: `@if (loading()) {
  <p>Chargement…</p>
} @else {
  @for (mission of missions(); track mission.id) {
    <tr>...</tr>
  } @empty {
    <p>Aucune mission</p>
  }
}`,
      source: 'features/missions/missions.component.html · features/concepts/concepts.component.html',
      liveExample: 'Toutes les listes de l’application utilisent @for avec track et @empty pour l’état vide.',
      image: '/images/angular/control-flow.svg',
      imageAlt: 'À gauche les directives *ngIf et *ngFor avec CommonModule, à droite les blocs @if, @for et @empty du template Angular 19.',
      imageCaption: 'Le template décrit les cas, le compilateur génère le rendu.'
    },
    {
      name: 'Formulaires réactifs',
      summary: 'FormBuilder + Validators dans le TypeScript, erreurs de l’API affichées champ par champ.',
      title: 'Les règles de saisie hors du DOM',
      explanation: 'Le formulaire est construit dans le composant avec FormBuilder et des contrôles typés. Les Validators (required, pattern, min, maxLength) sont testables sans navigateur. À la soumission, le backend revalide le DTO ; une réponse 400 avec fieldErrors est stockée dans un signal, et le template affiche le message sous l’input concerné, en plus des erreurs locales.',
      code: `readonly form = this.fb.group({
  matricule: ['', [Validators.required,
                   Validators.pattern(/^MIL-\\d{4}$/)]],
  unitId: this.fb.control<number | null>(null,
                   Validators.required)
});

// 400 du backend
this.fieldErrors.set(apiError.fieldErrors ?? {});
// template : fieldErrors()[name] sous l'input`,
      source: 'features/personnel/personnel.component.ts · core/http/api-error.util.ts',
      liveExample: 'Le formulaire personnel désactive le matricule en édition et affiche les erreurs serveur champ par champ.',
      image: '/images/angular/reactive-forms.svg',
      imageAlt: 'FormBuilder et Validators alimentent l’état du formulaire ; une réponse 400 renvoie fieldErrors affichés sous chaque input.',
      imageCaption: 'Le formulaire reste la source de l’état ; l’API complète la validation.'
    },
    {
      name: 'Intercepteurs HTTP fonctionnels',
      summary: 'Deux HttpInterceptorFn enchaînés : jeton Bearer, puis toast d’erreur centralisé.',
      title: 'Une seule chaîne pour tous les appels',
      explanation: 'withInterceptors enregistre des fonctions, pas des classes. authInterceptor court-circuite le login et ajoute le jeton aux autres requêtes. errorInterceptor transforme une HttpErrorResponse en message lisible : ApiError du backend, serveur injoignable (status 0) ou code HTTP générique. Le composant garde la main pour un traitement local, mais n’oublie jamais de notifier l’utilisateur.',
      code: `export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  const isLogin = req.url.includes('/api/auth/login');
  const authed = token && !isLogin
    ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } })
    : req;
  return next(authed).pipe(catchError(...));
};`,
      source: 'app.config.ts · core/http/auth.interceptor.ts · core/http/error.interceptor.ts',
      liveExample: 'Le login est exempté ; un 401 sur un appel protégé nettoie cc.session et renvoie vers /login?expired=1.',
      image: '/images/angular/http-interceptors.svg',
      imageAlt: 'La requête traverse authInterceptor qui ajoute le Bearer, puis errorInterceptor qui centralise le toast, avant d’atteindre l’API.',
      imageCaption: 'L’ordre compte : le jeton d’abord, l’erreur ensuite.'
    },
    {
      name: 'Modèles TypeScript & DTO',
      summary: 'Les interfaces du front reprennent les DTO du backend, jamais les entités JPA.',
      title: 'Un contrat stable, découplé de la base',
      explanation: 'Le backend ne sérialise jamais ses entités : il renvoie des records DTO. Les interfaces TypeScript de core/models reproduisent exactement ces DTO. Le front ne connaît donc ni lazy loading, ni relations JPA, ni champs internes. Quand le schéma SQL évolue, seul le mapper backend change ; l’écran dépend d’un contrat explicite.',
      code: `// backend : dto/personnel/PersonnelSummaryResponse.java
public record PersonnelSummaryResponse(
    Long id, String matricule, String fullName,
    String rank, String unitCode, String status) {}

// frontend : core/models/personnel.model.ts
export interface PersonnelSummary {
  id: number; matricule: string; fullName: string;
  rank: Rank; unitCode: string; status: PersonnelStatus;
}`,
      source: 'core/models/personnel.model.ts · dto/personnel/PersonnelSummaryResponse.java',
      liveExample: 'PersonnelSummary, MissionDetail et StructureDemo suivent les DTO ; aucune interface ne décrit une entité Hibernate.',
      image: '/images/angular/models-dto.svg',
      imageAlt: 'Le DTO PersonnelSummaryResponse du backend correspond à l’interface TypeScript PersonnelSummary, tandis que l’entité JPA est barrée.',
      imageCaption: 'Un même contrat des deux côtés, sans fuite de la persistance.'
    }
  ];

  readonly selectedOopStep = computed(() => this.oopSteps[this.activeOopStep()]);
  readonly selectedPillar = computed(() => {
    const index = this.selectedPillarIndex();
    if (index === null) return null;
    const apiPillar = this.oop()?.pillars[index];
    if (apiPillar) return apiPillar;
    const detail = this.oopPillarDetails[index];
    return detail ? { name: detail.title, liveExample: detail.source } : null;
  });
  readonly selectedPillarDetail = computed(() => {
    const index = this.selectedPillarIndex();
    return index === null ? null : this.oopPillarDetails[index] ?? null;
  });
  readonly selectedIoc = computed(() => {
    const index = this.selectedIocIndex();
    return index === null ? null : this.iocDetails[index] ?? null;
  });
  readonly selectedJpaStep = computed(() => this.jpaSteps[this.activeJpaStep()]);
  readonly selectedJpa = computed(() => {
    const index = this.selectedJpaIndex();
    return index === null ? null : this.jpaDetails[index] ?? null;
  });
  readonly selectedExceptionStep = computed(() => this.exceptionSteps[this.activeExceptionStep()]);
  readonly selectedException = computed(() => {
    const index = this.selectedExceptionIndex();
    return index === null ? null : this.exceptionDetails[index] ?? null;
  });
  readonly selectedSecurityStep = computed(() => this.securitySteps[this.activeSecurityStep()]);
  readonly selectedSecurity = computed(() => {
    const index = this.selectedSecurityIndex();
    return index === null ? null : this.securityDetails[index] ?? null;
  });
  readonly selectedStructureStep = computed(() => this.structureSteps[this.activeStructureStep()]);
  readonly selectedStructure = computed(() => {
    const index = this.selectedStructureIndex();
    return index === null ? null : this.structureDetails[index] ?? null;
  });
  readonly selectedAngularStep = computed(() => this.angularSteps[this.activeAngularStep()]);
  readonly selectedAngular = computed(() => {
    const index = this.selectedAngularIndex();
    return index === null ? null : this.angularDetails[index] ?? null;
  });
  readonly structureCount = computed(() => this.structures()?.structures.length ?? 0);

  ngOnInit(): void {
    forkJoin({
      oop: this.demoApi.oop(),
      structures: this.demoApi.structures()
    }).subscribe({
      next: ({ oop, structures }) => {
        this.oop.set(oop);
        this.structures.set(structures);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  selectTab(id: TabId): void {
    this.activeTab.set(id);
  }

  selectOopStep(index: number): void {
    this.activeOopStep.set(index);
  }

  moveOopStep(direction: -1 | 1): void {
    this.activeOopStep.update(index => (index + direction + this.oopSteps.length) % this.oopSteps.length);
  }

  openPillar(index: number): void {
    if (!this.oopPillarDetails[index]) {
      return;
    }
    this.selectedPillarIndex.set(index);
    this.pillarDialog.nativeElement.showModal();
  }

  closePillarDialog(): void {
    if (this.pillarDialog.nativeElement.open) {
      this.pillarDialog.nativeElement.close();
    }
    this.selectedPillarIndex.set(null);
  }

  onPillarDialogClick(event: MouseEvent): void {
    if (event.target === this.pillarDialog.nativeElement) {
      this.closePillarDialog();
    }
  }

  openIoc(index: number): void {
    if (!this.iocDetails[index]) {
      return;
    }

    this.selectedIocIndex.set(index);
    this.iocDialog.nativeElement.showModal();
  }

  closeIocDialog(): void {
    if (this.iocDialog.nativeElement.open) {
      this.iocDialog.nativeElement.close();
    }
    this.selectedIocIndex.set(null);
  }

  onIocDialogClick(event: MouseEvent): void {
    if (event.target === this.iocDialog.nativeElement) {
      this.closeIocDialog();
    }
  }

  selectJpaStep(index: number): void {
    this.activeJpaStep.set(index);
  }

  moveJpaStep(direction: -1 | 1): void {
    this.activeJpaStep.update(index => (index + direction + this.jpaSteps.length) % this.jpaSteps.length);
  }

  openJpa(index: number): void {
    if (!this.jpaDetails[index]) {
      return;
    }

    this.selectedJpaIndex.set(index);
    this.jpaDialog.nativeElement.showModal();
  }

  closeJpaDialog(): void {
    if (this.jpaDialog.nativeElement.open) {
      this.jpaDialog.nativeElement.close();
    }
    this.selectedJpaIndex.set(null);
  }

  onJpaDialogClick(event: MouseEvent): void {
    if (event.target === this.jpaDialog.nativeElement) {
      this.closeJpaDialog();
    }
  }

  selectExceptionStep(index: number): void {
    this.activeExceptionStep.set(index);
  }

  moveExceptionStep(direction: -1 | 1): void {
    this.activeExceptionStep.update(
      index => (index + direction + this.exceptionSteps.length) % this.exceptionSteps.length
    );
  }

  openException(index: number): void {
    if (!this.exceptionDetails[index]) {
      return;
    }

    this.selectedExceptionIndex.set(index);
    this.exceptionDialog.nativeElement.showModal();
  }

  closeExceptionDialog(): void {
    if (this.exceptionDialog.nativeElement.open) {
      this.exceptionDialog.nativeElement.close();
    }
    this.selectedExceptionIndex.set(null);
  }

  onExceptionDialogClick(event: MouseEvent): void {
    if (event.target === this.exceptionDialog.nativeElement) {
      this.closeExceptionDialog();
    }
  }

  selectSecurityStep(index: number): void {
    this.activeSecurityStep.set(index);
  }

  moveSecurityStep(direction: -1 | 1): void {
    this.activeSecurityStep.update(
      index => (index + direction + this.securitySteps.length) % this.securitySteps.length
    );
  }

  openSecurity(index: number): void {
    if (!this.securityDetails[index]) {
      return;
    }

    this.selectedSecurityIndex.set(index);
    this.securityDialog.nativeElement.showModal();
  }

  closeSecurityDialog(): void {
    if (this.securityDialog.nativeElement.open) {
      this.securityDialog.nativeElement.close();
    }
    this.selectedSecurityIndex.set(null);
  }

  onSecurityDialogClick(event: MouseEvent): void {
    if (event.target === this.securityDialog.nativeElement) {
      this.closeSecurityDialog();
    }
  }

  selectStructureStep(index: number): void {
    this.activeStructureStep.set(index);
  }

  moveStructureStep(direction: -1 | 1): void {
    this.activeStructureStep.update(
      index => (index + direction + this.structureSteps.length) % this.structureSteps.length
    );
  }

  openStructure(index: number): void {
    if (!this.structureDetails[index]) {
      return;
    }

    this.selectedStructureIndex.set(index);
    this.structureDialog.nativeElement.showModal();
  }

  closeStructureDialog(): void {
    if (this.structureDialog.nativeElement.open) {
      this.structureDialog.nativeElement.close();
    }
    this.selectedStructureIndex.set(null);
  }

  onStructureDialogClick(event: MouseEvent): void {
    if (event.target === this.structureDialog.nativeElement) {
      this.closeStructureDialog();
    }
  }

  openHierarchy(): void {
    this.hierarchyDialog.nativeElement.showModal();
  }

  closeHierarchy(): void {
    if (this.hierarchyDialog.nativeElement.open) {
      this.hierarchyDialog.nativeElement.close();
    }
  }

  onHierarchyDialogClick(event: MouseEvent): void {
    if (event.target === this.hierarchyDialog.nativeElement) {
      this.closeHierarchy();
    }
  }

  selectAngularStep(index: number): void {
    this.activeAngularStep.set(index);
  }

  moveAngularStep(direction: -1 | 1): void {
    this.activeAngularStep.update(
      index => (index + direction + this.angularSteps.length) % this.angularSteps.length
    );
  }

  openAngular(index: number): void {
    if (!this.angularDetails[index]) {
      return;
    }

    this.selectedAngularIndex.set(index);
    this.angularDialog.nativeElement.showModal();
  }

  closeAngularDialog(): void {
    if (this.angularDialog.nativeElement.open) {
      this.angularDialog.nativeElement.close();
    }
    this.selectedAngularIndex.set(null);
  }

  onAngularDialogClick(event: MouseEvent): void {
    if (event.target === this.angularDialog.nativeElement) {
      this.closeAngularDialog();
    }
  }

  openImageZoom(src: string, alt: string): void {
    this.zoomedImage.set({ src, alt });
    this.zoomDialog.nativeElement.showModal();
  }

  closeImageZoom(): void {
    if (this.zoomDialog.nativeElement.open) {
      this.zoomDialog.nativeElement.close();
    }
    this.zoomedImage.set(null);
  }

  onZoomDialogClick(event: MouseEvent): void {
    if (event.target === this.zoomDialog.nativeElement) {
      this.closeImageZoom();
    }
  }

  /**
   * Appelle volontairement l'endpoint qui déclare une exception vérifiée
   * (ReportGenerationException). Le texte est affiché tel quel.
   */
  loadReport(): void {
    this.reportLoading.set(true);
    this.reportError.set(null);
    this.http.get('/api/reports/units/1', { responseType: 'text' }).subscribe({
      next: text => {
        this.reportText.set(text);
        this.reportLoading.set(false);
      },
      error: error => {
        this.reportText.set(null);
        this.reportError.set(
          error?.error?.message ?? 'Impossible de générer le rapport.'
        );
        this.reportLoading.set(false);
      }
    });
  }

  /**
   * Appelle un endpoint protégé. L'intercepteur HTTP ajoute automatiquement
   * l'en-tête Authorization : aucun code spécifique dans ce composant.
   */
  loadProfile(): void {
    this.profileLoading.set(true);
    this.profileError.set(null);
    this.http.get<AuthUser>('/api/auth/me').subscribe({
      next: user => {
        this.profile.set(user);
        this.profileLoading.set(false);
      },
      error: () => {
        this.profileError.set('Profil indisponible : le jeton est peut-être expiré.');
        this.profileLoading.set(false);
      }
    });
  }
}
