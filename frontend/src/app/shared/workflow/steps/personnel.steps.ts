import {
  PersonnelDetail,
  PersonnelSummary,
  PromotionResponse,
  RANK_LABELS
} from '../../../core/models/personnel.model';
import { workflowTrace, WorkflowTrace } from '../workflow.model';

const skillsLiteral = (skills: string[]): string =>
  skills.length ? skills.map(skill => `'${skill}'`).join(', ') : '';

export function personnelCreateTrace(detail: PersonnelDetail): WorkflowTrace {
  const skills = skillsLiteral(detail.skills);
  const subtype = detail.category === 'SOLDAT' ? 'soldiers' : 'officers';
  const subtypeColumn = detail.category === 'SOLDAT' ? 'specialty' : 'command_level';
  const subtypeLiteral = detail.category === 'SOLDAT'
    ? `'${detail.specialty ?? ''}'`
    : String(detail.commandLevel ?? 0);
  const firstSkill = detail.skills[0] ?? 'Aucune compétence';

  return workflowTrace(
    'CRÉATION',
    'Nouveau militaire',
    `${detail.matricule} · ${detail.rankLabel} ${detail.fullName}`,
    [
      {
        label: 'Formulaire Angular',
        status: 'FRONT',
        title: 'Valider la saisie et construire le DTO',
        explanation: 'submit() vérifie le formulaire réactif. Tant que les Validators échouent, rien ne part. La liste de compétences est nettoyée puis le composant assemble un PersonnelCreateRequest typé.',
        code: `submit(): void {
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    return;
  }
  const raw = this.form.getRawValue();
  const skills = (raw.skillsText ?? '')
    .split(',').map(s => s.trim())
    .filter(s => s.length > 0);

  const request: PersonnelCreateRequest = {
    matricule: '${detail.matricule}',
    firstName: '${detail.firstName}',
    lastName: '${detail.lastName}',
    rank: '${detail.rank}',
    baseSalary: ${detail.baseSalary},
    unitId: ${detail.unitId},
    skills: [${skills}],
    type: '${detail.category}'
  };`,
        source: 'personnel.component.ts · submit()'
      },
      {
        label: 'POST signé',
        status: 'RÉSEAU',
        title: 'Le jeton part avec la requête',
        explanation: 'PersonnelService appelle POST /api/personnel. authInterceptor lit le signal du jeton et clone la requête pour ajouter l’en-tête Authorization, sauf sur le login. errorInterceptor reste en bout de chaîne pour les erreurs.',
        code: `this.api.create(request).subscribe({
  next: detail =>
    this.afterSave(detail, 'Militaire créé', true),
  error: error => this.afterSaveError(error)
});

// core/http/auth.interceptor.ts
const token = inject(AuthService).token();
const authed = req.clone({
  setHeaders: {
    Authorization: 'Bearer ' + token
  }
});
return next(authed);`,
        source: 'personnel.service.ts · auth.interceptor.ts'
      },
      {
        label: 'Contrôleur @Valid',
        status: 'API',
        title: 'Valider le DTO puis déléguer au service',
        explanation: 'Le contrôleur reste une fine couche HTTP. @Valid déclenche les annotations Jakarta du DTO avant l’appel ; le service renvoie le DTO créé et le contrôleur répond 201 Created avec l’URL de la ressource.',
        code: `@PostMapping
public ResponseEntity<PersonnelResponse> create(
        @Valid @RequestBody PersonnelCreateRequest request) {
    PersonnelResponse created = service.create(request);
    return ResponseEntity
        .created(URI.create(
            "/api/personnel/" + created.id()))
        .body(created);
}

// @NotBlank · @Pattern("^MIL-\\\\d{4}$")
// @NotNull · @DecimalMin("0.00")`,
        source: 'web/PersonnelController.java · create()'
      },
      {
        label: 'Service · règles',
        status: 'SERVICE',
        title: 'Unicité, unité, sous-type et transaction',
        explanation: 'Le service vérifie le matricule (409 en cas de doublon), charge l’unité (404 si absente), choisit le constructeur selon le type puis délègue la persistance. @Transactional garantit que tout réussit ou que tout est annulé.',
        code: `@Override
@Transactional
public PersonnelResponse create(PersonnelCreateRequest request) {
    if (personnel.existsByMatricule(request.matricule())) {
        throw new DuplicateMatriculeException(request.matricule());
    }
    Unit unit = findUnit(request.unitId());

    Personnel created = switch (request.type()) {
        case SOLDAT    -> createSoldier(request, unit);
        case OFFICIER  -> createOfficer(request, unit);
    };

    created.replaceSkills(request.skills());
    Personnel saved = personnel.save(created);
    return mapper.toDetail(saved);
}`,
        source: 'service/impl/PersonnelServiceImpl.java · create()'
      },
      {
        label: 'JPA · INSERT',
        status: 'JPA',
        title: 'Hibernate écrit dans trois tables',
        explanation: 'L’héritage JOINED sépare les colonnes communes et celles du sous-type. save() déclenche les INSERT, puis la collection de compétences remplit sa table de jointure. Le tout dans la même transaction.',
        code: `Personnel saved = personnel.save(created);

-- InheritanceType.JOINED
INSERT INTO personnel
  (matricule, first_name, last_name, rank,
   base_salary, unit_id, personnel_type)
VALUES
  ('${detail.matricule}', '${detail.firstName}',
   '${detail.lastName}', '${detail.rank}',
   ${detail.baseSalary}, ${detail.unitId}, '${detail.category}');

INSERT INTO ${subtype} (id, ${subtypeColumn})
VALUES (${detail.id}, ${subtypeLiteral});

INSERT INTO personnel_skills (personnel_id, skill)
VALUES (${detail.id}, '${firstSkill}');`,
        source: 'domain/Personnel.java · PersonnelRepository.save()'
      },
      {
        label: 'Réponse 201 · DTO',
        status: 'RÉPONSE',
        title: 'Mapper vers le DTO et rafraîchir la liste',
        explanation: 'Le mapper traduit l’entité en PersonnelResponse : aucun lazy loading ni relation JPA ne sort de l’API. Le front reçoit un 201, affiche la notification puis recharge la page courante. Le parcours s’ouvre sur cette création.',
        code: `// 201 Created
{
  "id": ${detail.id},
  "matricule": "${detail.matricule}",
  "fullName": "${detail.fullName}",
  "rankLabel": "${detail.rankLabel}",
  "unitCode": "${detail.unitCode}",
  "version": ${detail.version}
}

// personnel.component.ts
this.notifications.success(
  'Militaire créé : '
  + detail.rankLabel + ' ' + detail.fullName);
this.load();
this.workflow.show(trace);`,
        source: 'mapper/PersonnelMapper.java · afterSave()'
      }
    ]
  );
}

export function personnelReadTrace(detail: PersonnelDetail): WorkflowTrace {
  return workflowTrace(
    'LECTURE',
    'Fiche militaire',
    `${detail.matricule} · ${detail.rankLabel} ${detail.fullName}`,
    [
      {
        label: 'Appel Angular',
        status: 'FRONT',
        title: 'Demander la fiche via le service',
        explanation: 'Le clic sur « Voir » pose un indicateur de chargement puis délègue au service HTTP. Aucun accès direct à la base : le composant ne connaît que le contrat Observable<PersonnelDetail>.',
        code: `view(person: PersonnelSummary): void {
  this.detailLoading.set(true);
  this.api.get(person.id).subscribe({
    next: detail => {
      this.selected.set(detail);
      this.detailLoading.set(false);
    },
    error: () => this.detailLoading.set(false)
  });
}`,
        source: 'personnel.component.ts · view()'
      },
      {
        label: 'GET /api/personnel/{id}',
        status: 'RÉSEAU',
        title: 'Un GET signé par l’intercepteur',
        explanation: 'Le service compose l’URL avec l’identifiant. authInterceptor ajoute le jeton Bearer à toutes les requêtes hors login ; un 401 sur cet appel vide la session et renvoie vers l’écran de connexion.',
        code: `get(id: number): Observable<PersonnelDetail> {
  return this.http.get<PersonnelDetail>(
    '/api/personnel/' + id);
}

// auth.interceptor.ts
Authorization: Bearer <jwt>`,
        source: 'personnel.service.ts · auth.interceptor.ts'
      },
      {
        label: 'Contrôleur',
        status: 'API',
        title: 'Lire une ressource par son identifiant',
        explanation: 'Le contrôleur ne fait que relayer : @PathVariable extrait l’identifiant, le service renvoie le DTO et Spring sérialise la réponse en 200 OK.',
        code: `@GetMapping("/{id}")
public PersonnelResponse get(@PathVariable Long id) {
    return service.get(id);
}`,
        source: 'web/PersonnelController.java · get()'
      },
      {
        label: 'Service · mapper',
        status: 'SERVICE',
        title: 'Charger l’entité et produire le DTO',
        explanation: 'La transaction est en lecture seule. findEntity lève une ResourceNotFoundException (404) si l’identifiant n’existe pas ; le mapper convertit ensuite l’entité en PersonnelResponse. L’entité JPA ne quitte jamais la couche service.',
        code: `@Override
@Transactional(readOnly = true)
public PersonnelResponse get(Long id) {
    return mapper.toDetail(findEntity(id));
}

private Personnel findEntity(Long id) {
    return personnel.findById(id)
        .orElseThrow(() ->
            new ResourceNotFoundException(
                "Personnel", id));
}`,
        source: 'service/impl/PersonnelServiceImpl.java · get()'
      },
      {
        label: 'Réponse 200 · DTO',
        status: 'RÉPONSE',
        title: 'Afficher la fiche sans exposer l’entité',
        explanation: 'Le DTO ne contient que des champs plats : pas de collection lazy, pas de référence circulaire. Le front stocke la fiche dans un signal et la modale de détail se met à jour.',
        code: `// 200 OK — PersonnelResponse
{
  "id": ${detail.id},
  "matricule": "${detail.matricule}",
  "fullName": "${detail.fullName}",
  "unitName": "${detail.unitName}",
  "skills": [${skillsLiteral(detail.skills)}],
  "version": ${detail.version}
}

// personnel.component.ts
this.selected.set(detail);`,
        source: 'mapper/PersonnelMapper.java · personnel.component.ts'
      }
    ]
  );
}

export function personnelUpdateTrace(detail: PersonnelDetail): WorkflowTrace {
  const specialty = detail.category === 'SOLDAT' ? `'${detail.specialty ?? ''}'` : 'null';
  const commandLevel = detail.category === 'OFFICIER' ? String(detail.commandLevel ?? 0) : 'null';

  return workflowTrace(
    'MISE À JOUR',
    'Modifier un militaire',
    `${detail.matricule} · ${detail.rankLabel} ${detail.fullName}`,
    [
      {
        label: 'Formulaire édition',
        status: 'FRONT',
        title: 'Verrouiller l’identité et préparer le DTO',
        explanation: 'En édition, le matricule et le type sont désactivés : ils ne changent jamais. submit() assemble un PersonnelUpdateRequest qui ne contient que les champs modifiables, puis appelle update().',
        code: `// openEdit : identité figée
this.form.controls.matricule.disable();
this.form.controls.type.disable();

const request: PersonnelUpdateRequest = {
  firstName: '${detail.firstName}',
  lastName: '${detail.lastName}',
  rank: '${detail.rank}',
  baseSalary: ${detail.baseSalary},
  unitId: ${detail.unitId},
  skills: [${skillsLiteral(detail.skills)}],
  specialty: ${specialty},
  commandLevel: ${commandLevel}
};
this.api.update(id, request).subscribe(...);`,
        source: 'personnel.component.ts · submit()'
      },
      {
        label: 'PUT signé',
        status: 'RÉSEAU',
        title: 'Remplacer l’état de la ressource',
        explanation: 'Le service envoie un PUT avec l’identifiant dans l’URL. authInterceptor signe la requête ; errorInterceptor transforme un 400 de validation en fieldErrors affichés champ par champ.',
        code: `update(id: number, request: PersonnelUpdateRequest) {
  return this.http.put<PersonnelDetail>(
    '/api/personnel/' + id, request);
}

// En-tête ajouté par authInterceptor
Authorization: Bearer <jwt>`,
        source: 'personnel.service.ts · auth.interceptor.ts'
      },
      {
        label: 'Contrôleur @Valid',
        status: 'API',
        title: 'Revalider le DTO côté serveur',
        explanation: 'Le backend ne fait jamais confiance au client. @Valid applique les contraintes du PersonnelUpdateRequest (noms, salaire, unité, compétences) avant d’appeler le service.',
        code: `@PutMapping("/{id}")
public PersonnelResponse update(
        @PathVariable Long id,
        @Valid @RequestBody
        PersonnelUpdateRequest request) {
    return service.update(id, request);
}`,
        source: 'web/PersonnelController.java · update()'
      },
      {
        label: 'Service · règles',
        status: 'SERVICE',
        title: 'Mettre à jour l’identité et le sous-type',
        explanation: 'Le service recharge la personne et l’unité (404 sinon), met à jour l’identité, le grade, l’unité et les compétences. Les règles de sous-type sont vérifiées : un soldat ne peut pas recevoir de niveau de commandement, un officier de spécialité.',
        code: `@Override
@Transactional
public PersonnelResponse update(
        Long id, PersonnelUpdateRequest request) {
    Personnel person = findEntity(id);
    Unit unit = findUnit(request.unitId());

    person.updateIdentity(
        request.firstName(), request.lastName(),
        request.baseSalary());
    person.changeRank(request.rank());
    person.moveTo(unit);
    person.replaceSkills(request.skills());

    if (person instanceof Soldier soldier) {
        if (request.specialty() != null) {
            soldier.changeSpecialty(request.specialty());
        }
    } else if (person instanceof Officer officer) {
        if (request.commandLevel() != null) {
            officer.changeCommandLevel(
                request.commandLevel());
        }
    }
    return mapper.toDetail(person);
}`,
        source: 'service/impl/PersonnelServiceImpl.java · update()'
      },
      {
        label: 'JPA · dirty checking',
        status: 'JPA',
        title: 'Pas de save() : Hibernate détecte les changements',
        explanation: 'L’entité est managée dans la transaction. Au commit, Hibernate compare l’état initial et l’état courant, puis émet les UPDATE nécessaires. @Version ajoute un contrôle de concurrence optimiste : deux éditions simultanées ne peuvent pas écraser silencieusement la même fiche.',
        code: `-- flush automatique au commit
UPDATE personnel
SET first_name = '${detail.firstName}',
    last_name  = '${detail.lastName}',
    rank       = '${detail.rank}',
    base_salary = ${detail.baseSalary},
    unit_id    = ${detail.unitId},
    version    = version + 1
WHERE id = ${detail.id}
  AND version = ${Math.max(detail.version - 1, 0)};

DELETE FROM personnel_skills
WHERE personnel_id = ${detail.id};
INSERT INTO personnel_skills ...;`,
        source: 'domain/Personnel.java · @Version'
      },
      {
        label: 'Réponse 200 · DTO',
        status: 'RÉPONSE',
        title: 'Renvoyer la fiche à jour et rafraîchir la liste',
        explanation: 'Le mapper produit le DTO avec la nouvelle version. Le front ferme le formulaire, affiche le toast puis recharge la page : la ligne du tableau reflète immédiatement la modification.',
        code: `// 200 OK — PersonnelResponse
{
  "id": ${detail.id},
  "matricule": "${detail.matricule}",
  "fullName": "${detail.fullName}",
  "rankLabel": "${detail.rankLabel}",
  "version": ${detail.version}
}

this.notifications.success('Fiche mise à jour');
this.load();
this.workflow.show(trace);`,
        source: 'mapper/PersonnelMapper.java · afterSave()'
      }
    ]
  );
}

export function personnelDeleteTrace(person: PersonnelSummary): WorkflowTrace {
  return workflowTrace(
    'SUPPRESSION',
    'Supprimer un militaire',
    `${person.matricule} · ${person.rankLabel} ${person.fullName}`,
    [
      {
        label: 'Confirmation',
        status: 'FRONT',
        title: 'Demander confirmation avant l’irréversible',
        explanation: 'La suppression n’est jamais déclenchée directement depuis la ligne. Une modale de confirmation mémorise la cible ; confirmDelete() appelle ensuite le service avec son identifiant.',
        code: `confirmDelete(): void {
  const target = this.deleteTarget();
  if (!target) {
    return;
  }
  this.deleting.set(true);
  this.api.delete(target.id).subscribe({
    next: () => {
      this.notifications.success(
        'Militaire supprimé : ' + target.fullName);
      this.load();
      this.workflow.show(trace);
    },
    error: () => this.deleting.set(false)
  });
}`,
        source: 'personnel.component.ts · confirmDelete()'
      },
      {
        label: 'DELETE 204',
        status: 'API',
        title: 'Répondre sans corps',
        explanation: 'Le contrôleur expose DELETE /api/personnel/{id}. En cas de succès, Spring répond 204 No Content : il n’y a rien à sérialiser.',
        code: `@DeleteMapping("/{id}")
@ResponseStatus(HttpStatus.NO_CONTENT)
public void delete(@PathVariable Long id) {
    service.delete(id);
}`,
        source: 'web/PersonnelController.java · delete()'
      },
      {
        label: 'Service · garde métier',
        status: 'SERVICE',
        title: 'Refuser de casser une affectation',
        explanation: 'Le service charge la personne (404 sinon). Si elle est affectée à une mission, une BusinessRuleException empêche la suppression : la règle métier protège l’intégrité des données. Sinon, l’entité est supprimée.',
        code: `@Override
@Transactional
public void delete(Long id) {
    Personnel person = findEntity(id);
    if (!person.getMissions().isEmpty()) {
        throw new BusinessRuleException(
            "Impossible de supprimer un militaire "
            + "affecté à une mission");
    }
    personnel.delete(person);
}`,
        source: 'service/impl/PersonnelServiceImpl.java · delete()'
      },
      {
        label: 'JPA · DELETE',
        status: 'JPA',
        title: 'Supprimer la ligne et les jointures',
        explanation: 'Hibernate supprime la ligne personnel et les lignes de la collection personnel_skills. Le contrôle 404/409 est fait avant, donc la transaction ne laisse pas de données partielles.',
        code: `-- flush au commit
DELETE FROM personnel_skills
WHERE personnel_id = ${person.id};

DELETE FROM personnel
WHERE id = ${person.id};

-- Contrôle préalable :
-- mission_personnel ne doit plus référencer
-- ce militaire.`,
        source: 'domain/Personnel.java · PersonnelRepository.delete()'
      }
    ]
  );
}

export function personnelActiveTrace(detail: PersonnelDetail): WorkflowTrace {
  const active = detail.active;
  return workflowTrace(
    active ? 'ACTIVATION' : 'DÉSACTIVATION',
    active ? 'Réactiver un militaire' : 'Désactiver un militaire',
    `${detail.matricule} · ${detail.rankLabel} ${detail.fullName}`,
    [
      {
        label: 'Action directe',
        status: 'FRONT',
        title: 'Basculer l’état sans formulaire',
        explanation: 'Le bouton envoie l’état opposé à l’état courant. Aucun formulaire : l’opération est un PATCH ciblé, plus léger qu’un PUT complet.',
        code: `toggleActive(person: PersonnelSummary): void {
  this.api.setActive(
    person.id, !person.active
  ).subscribe({
    next: detail => {
      this.notifications.success(
        detail.fullName + ' est maintenant '
        + (detail.active ? 'actif' : 'inactif'));
      this.load();
      this.workflow.show(trace);
    }
  });
}`,
        source: 'personnel.component.ts · toggleActive()'
      },
      {
        label: 'PATCH /active',
        status: 'API',
        title: 'Un paramètre de requête, pas un corps',
        explanation: 'Le contrôleur lit active dans la query string et délègue au service. Le verbe PATCH exprime une modification partielle de la ressource.',
        code: `@PatchMapping("/{id}/active")
public PersonnelResponse setActive(
        @PathVariable Long id,
        @RequestParam boolean active) {
    return service.setActive(id, active);
}`,
        source: 'web/PersonnelController.java · setActive()'
      },
      {
        label: 'Service · domaine',
        status: 'SERVICE',
        title: 'Appeler le comportement du domaine',
        explanation: 'Le service ne modifie pas le booléen à la main : il appelle reactivate() ou deactivate(). La règle vit dans l’entité, pas dans le contrôleur.',
        code: `@Override
@Transactional
public PersonnelResponse setActive(
        Long id, boolean active) {
    Personnel person = findEntity(id);
    if (active) {
        person.reactivate();
    } else {
        person.deactivate();
    }
    return mapper.toDetail(person);
}`,
        source: 'service/impl/PersonnelServiceImpl.java · setActive()'
      },
      {
        label: 'JPA · UPDATE',
        status: 'JPA',
        title: 'Un seul champ modifié, une version incrémentée',
        explanation: 'Le dirty checking n’émet qu’un UPDATE de la colonne active (et de version). Le DTO renvoyé porte le nouvel état, que le front affiche et recharge.',
        code: `UPDATE personnel
SET active = ${active},
    version = version + 1
WHERE id = ${detail.id}
  AND version = ${Math.max(detail.version - 1, 0)};

// 200 OK — PersonnelResponse
{
  "id": ${detail.id},
  "active": ${active},
  "version": ${detail.version}
}`,
        source: 'domain/Personnel.java · @Version'
      }
    ]
  );
}

export function personnelPromoteTrace(result: PromotionResponse): WorkflowTrace {
  const person = result.personnel;
  return workflowTrace(
    'PROMOTION',
    'Promouvoir un militaire',
    `${person.matricule} · ${RANK_LABELS[result.previousRank]} → ${RANK_LABELS[result.newRank]}`,
    [
      {
        label: 'Choix de la politique',
        status: 'FRONT',
        title: 'Envoyer la stratégie choisie',
        explanation: 'La modale propose deux politiques. Le nom du bean est envoyé en paramètre de requête ; le backend choisit l’implémentation correspondante sans if/else.',
        code: `confirmPromote(): void {
  const target = this.promoteTarget();
  if (!target) {
    return;
  }
  this.promoting.set(true);
  this.api.promote(
    target.id, this.promotePolicy()
  ).subscribe({
    next: result => {
      this.notifications.success(
        result.personnel.fullName + ' : '
        + result.previousRank + ' -> '
        + result.newRank);
      this.load();
      this.workflow.show(trace);
    }
  });
}`,
        source: 'personnel.component.ts · confirmPromote()'
      },
      {
        label: 'POST /promote',
        status: 'API',
        title: 'La politique est un paramètre',
        explanation: 'Le contrôleur accepte le nom de la politique avec une valeur par défaut. Aucune logique de promotion dans la couche web : tout est délégué au service.',
        code: `@PostMapping("/{id}/promote")
public PromotionResponse promote(
        @PathVariable Long id,
        @RequestParam(defaultValue =
            "standardPromotionPolicy") String policy) {
    return service.promote(id, policy);
}`,
        source: 'web/PersonnelController.java · promote()'
      },
      {
        label: 'Service · stratégie',
        status: 'SERVICE',
        title: 'Choisir l’implémentation dans une Map',
        explanation: 'Spring injecte toutes les implémentations de PromotionPolicy dans une Map (nom du bean → stratégie). Le service résout la politique demandée, calcule le grade cible et délègue la mutation à l’entité.',
        code: `@Override
@Transactional
public PromotionResponse promote(
        Long id, String policyName) {
    Personnel person = findEntity(id);
    Rank previous = person.getRank();

    PromotionPolicy policy =
        promotionPolicies.get(policyName);
    if (policy == null) {
        throw new InvalidRequestException(
            "Politique inconnue : " + policyName);
    }

    Rank target = policy.nextRank(previous);
    person.promoteTo(target);

    return new PromotionResponse(
        mapper.toDetail(person),
        policy.name(),
        previous,
        person.getRank());
}`,
        source: 'service/impl/PersonnelServiceImpl.java · promote()'
      },
      {
        label: 'Polymorphisme',
        status: 'MÉTIER',
        title: 'Deux règles, un seul contrat',
        explanation: 'StandardPromotionPolicy avance d’un grade ; WartimePromotionPolicy en saute un. Le service ne connaît que l’interface : ajouter une politique ne modifie ni le contrôleur ni le service.',
        code: `public interface PromotionPolicy {
    String name();
    Rank nextRank(Rank current);
}

@Component("standardPromotionPolicy")
class StandardPromotionPolicy
        implements PromotionPolicy {
    public Rank nextRank(Rank current) {
        return switch (current) {
            case SOLDAT -> Rank.CAPORAL;
            case CAPORAL -> Rank.SERGENT;
            // ... un grade plus haut
        };
    }
}

@Component("wartimePromotionPolicy")
class WartimePromotionPolicy
        implements PromotionPolicy {
    public Rank nextRank(Rank current) {
        return switch (current) {
            case SOLDAT -> Rank.SERGENT;
            case CAPORAL -> Rank.LIEUTENANT;
            // ... saute un grade
        };
    }
}`,
        source: 'oop/PromotionPolicy.java · implémentations'
      },
      {
        label: 'JPA · UPDATE',
        status: 'JPA',
        title: 'Persister le nouveau grade',
        explanation: 'promoteTo() change le grade de l’entité managée. Au commit, Hibernate émet un UPDATE et incrémente la version. La réponse contient l’ancien et le nouveau grade pour que le front affiche la transition.',
        code: `UPDATE personnel
SET rank = '${person.rank}',
    version = version + 1
WHERE id = ${person.id}
  AND version = ${Math.max(person.version - 1, 0)};

// 200 OK — PromotionResponse
{
  "previousRank": "${result.previousRank}",
  "newRank": "${result.newRank}",
  "policy": "${result.policy}"
}`,
        source: 'domain/Personnel.java · @Version'
      }
    ]
  );
}
