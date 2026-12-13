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

interface IocDetail {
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

  readonly tabs: Tab[] = [
    { id: 'oop', label: 'POO', hint: '4 piliers, interfaces, abstraites' },
    { id: 'ioc', label: 'IoC & Spring', hint: 'injection, beans, stratégies' },
    { id: 'jpa', label: 'JPA', hint: 'EAGER, LAZY, N+1, DTO' },
    { id: 'exceptions', label: 'Exceptions', hint: 'checked, unchecked, handler' },
    { id: 'securite', label: 'Sécurité', hint: 'JWT, login/logout, rôles' },
    { id: 'structures', label: 'Structures', hint: 'List, Set, Map, Queue' },
    { id: 'angular', label: 'Angular 19', hint: 'signals, control flow, HTTP' }
  ];

  readonly activeTab = signal<TabId>('oop');
  readonly activeOopStep = signal(0);
  readonly selectedPillarIndex = signal<number | null>(null);
  readonly selectedIocIndex = signal<number | null>(null);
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
    }
  ];

  readonly iocDetails: IocDetail[] = [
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

  readonly selectedOopStep = computed(() => this.oopSteps[this.activeOopStep()]);
  readonly selectedPillar = computed(() => {
    const index = this.selectedPillarIndex();
    return index === null ? null : this.oop()?.pillars[index] ?? null;
  });
  readonly selectedPillarDetail = computed(() => {
    const index = this.selectedPillarIndex();
    return index === null ? null : this.oopPillarDetails[index] ?? null;
  });
  readonly selectedIoc = computed(() => {
    const index = this.selectedIocIndex();
    return index === null ? null : this.iocDetails[index] ?? null;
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
    if (!this.oop()?.pillars[index] || !this.oopPillarDetails[index]) {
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
