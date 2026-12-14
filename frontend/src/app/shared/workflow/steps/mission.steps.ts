import {
  MissionDetail,
  MissionSummary
} from '../../../core/models/mission.model';
import { PersonnelSummary } from '../../../core/models/personnel.model';
import { workflowTrace, WorkflowTrace } from '../workflow.model';

export function missionCreateTrace(mission: MissionDetail): WorkflowTrace {
  return workflowTrace(
    'CRÉATION',
    'Nouvelle mission',
    `${mission.code} · ${mission.title}`,
    [
      {
        label: 'Formulaire Angular',
        status: 'FRONT',
        title: 'Valider et construire le DTO',
        explanation: 'Le formulaire réactif vérifie le code, le titre, la priorité et l’unité. Les dates vides deviennent null. Le composant assemble un MissionRequest puis appelle create().',
        code: `submit(): void {
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    return;
  }
  const raw = this.form.getRawValue();
  const request: MissionRequest = {
    code: '${mission.code}',
    title: '${mission.title}',
    description: '${mission.description ?? ''}',
    priority: '${mission.priority}',
    startDate: ${mission.startDate ? `'${mission.startDate}'` : 'null'},
    endDate: ${mission.endDate ? `'${mission.endDate}'` : 'null'},
    unitId: ${mission.unitId}
  };
  this.api.create(request).subscribe(...);
}`,
        source: 'missions.component.ts · submit()'
      },
      {
        label: 'POST signé',
        status: 'RÉSEAU',
        title: 'Créer la mission via l’API',
        explanation: 'MissionService envoie le POST. authInterceptor ajoute le jeton Bearer ; errorInterceptor transforme les erreurs en toasts lisibles.',
        code: `create(request: MissionRequest) {
  return this.http.post<MissionDetail>(
    '/api/missions', request);
}

// auth.interceptor.ts
Authorization: Bearer <jwt>`,
        source: 'mission.service.ts · auth.interceptor.ts'
      },
      {
        label: 'Contrôleur @Valid',
        status: 'API',
        title: 'Valider le DTO et répondre 201',
        explanation: '@Valid applique les annotations Jakarta du MissionRequest. Le contrôleur renvoie 201 Created avec le DTO de la mission créée.',
        code: `@PostMapping
public ResponseEntity<MissionResponse> create(
        @Valid @RequestBody MissionRequest request) {
    MissionResponse created = service.create(request);
    return ResponseEntity
        .created(URI.create(
            "/api/missions/" + created.id()))
        .body(created);
}`,
        source: 'web/MissionController.java · create()'
      },
      {
        label: 'Service · règles',
        status: 'SERVICE',
        title: 'Code unique, unité existante, statut initial',
        explanation: 'Le service refuse un code déjà utilisé (409) et une unité inconnue (404). Le constructeur de Mission initialise le statut à PLANIFIEE et valide les dates. save() persiste l’entité.',
        code: `@Override
@Transactional
public MissionResponse create(MissionRequest request) {
    if (missions.existsByCode(request.code())) {
        throw new DuplicateResourceException(
            "code", request.code());
    }
    Unit unit = findUnit(request.unitId());
    Mission mission = new Mission(
        request.code(),
        request.title(),
        request.description(),
        request.priority(),
        request.startDate(),
        request.endDate(),
        unit);
    Mission saved = missions.save(mission);
    return mapper.toDetail(saved);
}`,
        source: 'service/impl/MissionServiceImpl.java · create()'
      },
      {
        label: 'JPA · INSERT',
        status: 'JPA',
        title: 'Écrire la mission et son statut',
        explanation: 'Hibernate insère la mission avec le statut PLANIFIEE, la priorité et la clé étrangère vers l’unité. La table d’affectation mission_personnel reste vide à la création.',
        code: `INSERT INTO missions
  (code, title, description, status,
   priority, start_date, end_date,
   unit_id, version)
VALUES
  ('${mission.code}', '${mission.title}',
   '${mission.description ?? ''}', 'PLANIFIEE',
   '${mission.priority}', ${mission.startDate ? `'${mission.startDate}'` : 'NULL'},
   ${mission.endDate ? `'${mission.endDate}'` : 'NULL'},
   ${mission.unitId}, 0);`,
        source: 'domain/Mission.java · MissionRepository.save()'
      },
      {
        label: 'Réponse 201 · DTO',
        status: 'RÉPONSE',
        title: 'Mapper la mission et rafraîchir la liste',
        explanation: 'Le mapper produit un MissionResponse avec les libellés et la liste des affectés (vide ici). Le front affiche le toast, recharge les missions et ouvre le parcours.',
        code: `// 201 Created — MissionResponse
{
  "id": ${mission.id},
  "code": "${mission.code}",
  "status": "${mission.status}",
  "statusLabel": "${mission.statusLabel}",
  "priorityLabel": "${mission.priorityLabel}",
  "unitCode": "${mission.unitCode}",
  "assignedPersonnel": [],
  "version": ${mission.version}
}

this.notifications.success(
  'Mission créée : ' + mission.code);
this.load();
this.workflow.show(trace);`,
        source: 'mapper/MissionMapper.java · toDetail()'
      }
    ]
  );
}

export function missionReadTrace(mission: MissionDetail): WorkflowTrace {
  return workflowTrace(
    'LECTURE',
    'Détail d’une mission',
    `${mission.code} · ${mission.title}`,
    [
      {
        label: 'Appel Angular',
        status: 'FRONT',
        title: 'Charger le détail de la mission',
        explanation: 'La liste ne contient que des résumés. Le bouton Détail charge la fiche complète avec la liste des militaires affectés.',
        code: `view(mission: MissionSummary): void {
  this.detailLoading.set(true);
  this.api.get(mission.id).subscribe({
    next: detail => {
      this.selected.set(detail);
      this.detailLoading.set(false);
      this.workflow.show(
        missionReadTrace(detail));
    },
    error: () => this.detailLoading.set(false)
  });
}`,
        source: 'missions.component.ts · view()'
      },
      {
        label: 'GET /api/missions/{id}',
        status: 'RÉSEAU',
        title: 'Un GET signé',
        explanation: 'Le service compose l’URL et les intercepteurs ajoutent le jeton et gèrent les erreurs.',
        code: `get(id: number): Observable<MissionDetail> {
  return this.http.get<MissionDetail>(
    '/api/missions/' + id);
}

Authorization: Bearer <jwt>`,
        source: 'mission.service.ts · auth.interceptor.ts'
      },
      {
        label: 'Contrôleur',
        status: 'API',
        title: 'Relayer l’identifiant au service',
        explanation: 'Aucune règle dans le contrôleur : @PathVariable transmet l’identifiant et le DTO est sérialisé en 200 OK.',
        code: `@GetMapping("/{id}")
public MissionResponse get(@PathVariable Long id) {
    return service.get(id);
}`,
        source: 'web/MissionController.java · get()'
      },
      {
        label: 'Service · mapper',
        status: 'SERVICE',
        title: 'Charger l’entité et assembler les affectés',
        explanation: 'findEntity lève une 404 si la mission n’existe pas. Le mapper parcourt la collection assignedPersonnel dans la transaction et convertit chaque personne en PersonnelSummaryResponse : aucune entité ne sort de l’API.',
        code: `@Override
@Transactional(readOnly = true)
public MissionResponse get(Long id) {
    return mapper.toDetail(findEntity(id));
}

// MissionMapper.toDetail()
List<PersonnelSummaryResponse> assigned =
    mission.getAssignedPersonnel().stream()
        .map(personnelMapper::toSummary)
        .sorted(comparing(PersonnelSummaryResponse
            ::matricule))
        .toList();`,
        source: 'service/impl/MissionServiceImpl.java · MissionMapper.java'
      },
      {
        label: 'Réponse 200 · DTO',
        status: 'RÉPONSE',
        title: 'Ouvrir la fiche avec ses affectés',
        explanation: 'Le DTO contient le statut, la priorité, les dates, l’unité et les affectés triés par matricule. Le front ouvre la modale de détail.',
        code: `// 200 OK — MissionResponse
{
  "id": ${mission.id},
  "code": "${mission.code}",
  "status": "${mission.status}",
  "priorityLabel": "${mission.priorityLabel}",
  "unitName": "${mission.unitName}",
  "assignedPersonnel": ${mission.assignedPersonnel.length},
  "version": ${mission.version}
}

this.selected.set(detail);`,
        source: 'mapper/MissionMapper.java · toDetail()'
      }
    ]
  );
}

export function missionUpdateTrace(mission: MissionDetail): WorkflowTrace {
  return workflowTrace(
    'MISE À JOUR',
    'Modifier une mission',
    `${mission.code} · ${mission.title}`,
    [
      {
        label: 'Formulaire édition',
        status: 'FRONT',
        title: 'Préremplir et figer le code',
        explanation: 'Le code identifie la mission et ne change pas. Le formulaire est prérempli avec la fiche complète, puis submit() envoie un MissionUpdateRequest.',
        code: `openEdit(mission: MissionSummary): void {
  this.api.get(mission.id).subscribe({
    next: detail => {
      this.editingId.set(detail.id);
      this.form.reset({
        code: detail.code,
        title: detail.title,
        description: detail.description ?? '',
        priority: detail.priority,
        startDate: detail.startDate ?? '',
        endDate: detail.endDate ?? '',
        unitId: detail.unitId
      });
      this.form.controls.code.disable();
      this.formOpen.set(true);
    }
  });
}`,
        source: 'missions.component.ts · openEdit()'
      },
      {
        label: 'PUT /api/missions/{id}',
        status: 'RÉSEAU',
        title: 'Envoyer les champs modifiables',
        explanation: 'MissionUpdateRequest ne contient pas le code. Le PUT remplace les champs éditables et laisse le statut et les affectations inchangés.',
        code: `const request: MissionUpdateRequest = {
  title: '${mission.title}',
  description: '${mission.description ?? ''}',
  priority: '${mission.priority}',
  startDate: ${mission.startDate ? `'${mission.startDate}'` : 'null'},
  endDate: ${mission.endDate ? `'${mission.endDate}'` : 'null'},
  unitId: ${mission.unitId}
};
this.api.update(id, request).subscribe(...);`,
        source: 'missions.component.ts · mission.service.ts'
      },
      {
        label: 'Contrôleur @Valid',
        status: 'API',
        title: 'Revalider le DTO de mise à jour',
        explanation: '@Valid vérifie les contraintes du MissionUpdateRequest (titre, priorité, unité).',
        code: `@PutMapping("/{id}")
public MissionResponse update(
        @PathVariable Long id,
        @Valid @RequestBody
        MissionUpdateRequest request) {
    return service.update(id, request);
}`,
        source: 'web/MissionController.java · update()'
      },
      {
        label: 'Service · domaine',
        status: 'SERVICE',
        title: 'Déléguer à updateDetails()',
        explanation: 'Le service recharge la mission et l’unité (404 sinon), puis appelle updateDetails(). L’entité valide les dates ; le statut n’est pas modifié par cette opération.',
        code: `@Override
@Transactional
public MissionResponse update(
        Long id, MissionUpdateRequest request) {
    Mission mission = findEntity(id);
    Unit unit = findUnit(request.unitId());
    mission.updateDetails(
        request.title(),
        request.description(),
        request.priority(),
        request.startDate(),
        request.endDate(),
        unit);
    return mapper.toDetail(mission);
}`,
        source: 'service/impl/MissionServiceImpl.java · update()'
      },
      {
        label: 'JPA · dirty checking',
        status: 'JPA',
        title: 'Un UPDATE versionné au commit',
        explanation: 'L’entité managée est modifiée dans la transaction. Hibernate émet un UPDATE au flush et incrémente @Version pour détecter les écritures concurrentes.',
        code: `UPDATE missions
SET title = '${mission.title}',
    description = '${mission.description ?? ''}',
    priority = '${mission.priority}',
    start_date = ${mission.startDate ? `'${mission.startDate}'` : 'NULL'},
    end_date = ${mission.endDate ? `'${mission.endDate}'` : 'NULL'},
    unit_id = ${mission.unitId},
    version = version + 1
WHERE id = ${mission.id}
  AND version = ${Math.max(mission.version - 1, 0)};`,
        source: 'domain/Mission.java · @Version'
      },
      {
        label: 'Réponse 200 · DTO',
        status: 'RÉPONSE',
        title: 'Renvoyer la mission à jour',
        explanation: 'Le mapper renvoie le DTO complet avec les affectés. Le front ferme le formulaire, notifie et recharge la liste.',
        code: `// 200 OK — MissionResponse
{
  "id": ${mission.id},
  "code": "${mission.code}",
  "status": "${mission.status}",
  "priorityLabel": "${mission.priorityLabel}",
  "version": ${mission.version}
}

this.notifications.success(
  'Mission mise à jour : ' + mission.code);
this.load();
this.workflow.show(trace);`,
        source: 'mapper/MissionMapper.java · toDetail()'
      }
    ]
  );
}

export function missionDeleteTrace(mission: MissionSummary): WorkflowTrace {
  return workflowTrace(
    'SUPPRESSION',
    'Supprimer une mission',
    `${mission.code} · ${mission.title}`,
    [
      {
        label: 'Confirmation',
        status: 'FRONT',
        title: 'Confirmer la suppression',
        explanation: 'La suppression est précédée d’une modale de confirmation. confirmDelete() appelle ensuite DELETE avec l’identifiant de la mission.',
        code: `confirmDelete(): void {
  const target = this.deleteTarget();
  if (!target) {
    return;
  }
  this.deleting.set(true);
  this.api.delete(target.id).subscribe({
    next: () => {
      this.notifications.success(
        'Mission supprimée : ' + target.code);
      this.load();
      this.workflow.show(trace);
    },
    error: () => this.deleting.set(false)
  });
}`,
        source: 'missions.component.ts · confirmDelete()'
      },
      {
        label: 'DELETE 204',
        status: 'API',
        title: 'Supprimer via l’API',
        explanation: 'Le contrôleur répond 204 No Content en cas de succès.',
        code: `@DeleteMapping("/{id}")
@ResponseStatus(HttpStatus.NO_CONTENT)
public void delete(@PathVariable Long id) {
    service.delete(id);
}`,
        source: 'web/MissionController.java · delete()'
      },
      {
        label: 'Service · transaction',
        status: 'SERVICE',
        title: 'Charger puis supprimer l’entité',
        explanation: 'findEntity lève une 404 si la mission n’existe pas. La suppression est faite dans une transaction.',
        code: `@Override
@Transactional
public void delete(Long id) {
    Mission mission = findEntity(id);
    missions.delete(mission);
}`,
        source: 'service/impl/MissionServiceImpl.java · delete()'
      },
      {
        label: 'JPA · DELETE',
        status: 'JPA',
        title: 'Nettoyer la table d’affectation',
        explanation: 'La relation ManyToMany possède une table de jointure mission_personnel. Hibernate supprime d’abord les lignes d’affectation puis la mission ; aucune donnée orpheline ne reste.',
        code: `-- Relation @ManyToMany
DELETE FROM mission_personnel
WHERE mission_id = ${mission.id};

DELETE FROM missions
WHERE id = ${mission.id};`,
        source: 'domain/Mission.java · mission_personnel'
      }
    ]
  );
}

export function missionAssignTrace(mission: MissionDetail): WorkflowTrace {
  return workflowTrace(
    'AFFECTATION',
    'Affecter du personnel',
    `${mission.code} · ${mission.assignedPersonnel.length} affecté(s)`,
    [
      {
        label: 'Sélection Angular',
        status: 'FRONT',
        title: 'Envoyer les identifiants cochés',
        explanation: 'La modale filtre le personnel déjà affecté. confirmAssign() transforme la sélection en tableau d’identifiants et appelle assign().',
        code: `confirmAssign(): void {
  const target = this.assignTarget();
  const ids = this.selectedPersonnelIds();
  if (!target || ids.length === 0) {
    return;
  }
  this.assigning.set(true);
  this.api.assign(target.id, ids).subscribe({
    next: detail => {
      this.notifications.success(
        ids.length + ' militaire(s) affecté(s)');
      this.refreshDetail(detail);
      this.workflow.show(
        missionAssignTrace(detail));
    }
  });
}`,
        source: 'missions.component.ts · confirmAssign()'
      },
      {
        label: 'POST /assign',
        status: 'API',
        title: 'Un DTO avec une liste d’identifiants',
        explanation: 'AssignPersonnelRequest porte un Set<Long> non vide (@NotEmpty). Le contrôleur transmet la requête validée au service.',
        code: `public record AssignPersonnelRequest(
    @NotEmpty Set<Long> personnelIds) {}

@PostMapping("/{id}/assign")
public MissionResponse assign(
        @PathVariable Long id,
        @Valid @RequestBody
        AssignPersonnelRequest request) {
    return service.assign(id, request);
}`,
        source: 'web/MissionController.java · assign()'
      },
      {
        label: 'Service · chargement',
        status: 'SERVICE',
        title: 'Vérifier que tout le monde existe',
        explanation: 'Le service charge la mission (404 sinon) et toutes les personnes en une requête. Si le nombre trouvé diffère du nombre demandé, une 404 est levée : aucune affectation partielle.',
        code: `@Override
@Transactional
public MissionResponse assign(
        Long id, AssignPersonnelRequest request) {
    Mission mission = findEntity(id);
    Set<Long> ids = request.personnelIds();

    List<Personnel> found =
        personnel.findAllById(ids);
    if (found.size() != ids.size()) {
        throw new ResourceNotFoundException(
            "Personnel", "un ou plusieurs identifiants");
    }
    found.forEach(mission::assign);
    return mapper.toDetail(mission);
}`,
        source: 'service/impl/MissionServiceImpl.java · assign()'
      },
      {
        label: 'Règles du domaine',
        status: 'MÉTIER',
        title: 'Planifiée, actif, non doublon, plafond',
        explanation: 'Mission.assign() centralise les invariants : la mission doit être PLANIFIEE, la personne active et rattachée à une unité, pas déjà affectée, et l’effectif ne dépasse pas 10.',
        code: `public void assign(Personnel person) {
    if (status != MissionStatus.PLANIFIEE) {
        throw new BusinessRuleException(
            "Seule une mission planifiée...");
    }
    if (!person.canBeDeployed()) {
        throw new BusinessRuleException(
            "Le personnel est inactif...");
    }
    if (assignedPersonnel.contains(person)) {
        throw new BusinessRuleException(
            "Déjà affecté à cette mission");
    }
    if (assignedPersonnel.size() >= MAX_ASSIGNED) {
        throw new BusinessRuleException(
            "Maximum 10 personnes");
    }
    assignedPersonnel.add(person);
}`,
        source: 'domain/Mission.java · assign()'
      },
      {
        label: 'JPA · jointure',
        status: 'JPA',
        title: 'Insérer les lignes mission_personnel',
        explanation: 'Hibernate synchronise la collection ManyToMany en insérant une ligne par personne. La réponse renvoie la mission complète avec ses affectés triés.',
        code: `INSERT INTO mission_personnel
  (mission_id, personnel_id)
VALUES (${mission.id}, ...);

// 200 OK — MissionResponse
{
  "id": ${mission.id},
  "code": "${mission.code}",
  "assignedPersonnel": ${mission.assignedPersonnel.length}
}`,
        source: 'domain/Mission.java · @JoinTable'
      }
    ]
  );
}

export function missionUnassignTrace(
  mission: MissionDetail,
  person: PersonnelSummary
): WorkflowTrace {
  return workflowTrace(
    'RETRAIT',
    'Retirer un militaire de la mission',
    `${mission.code} · ${person.matricule} ${person.fullName}`,
    [
      {
        label: 'Action Angular',
        status: 'FRONT',
        title: 'Appeler DELETE sur l’affectation',
        explanation: 'Le bouton Retirer envoie l’identifiant de la mission et celui de la personne dans l’URL. Aucun corps de requête.',
        code: `unassign(
  mission: MissionDetail,
  person: PersonnelSummary
): void {
  this.busy.set(true);
  this.api.unassign(mission.id, person.id)
    .subscribe({
      next: detail => {
        this.notifications.info(
          person.fullName + ' retiré de ' + detail.code);
        this.refreshDetail(detail);
        this.workflow.show(
          missionUnassignTrace(detail, person));
      },
      error: () => this.busy.set(false)
    });
}`,
        source: 'missions.component.ts · unassign()'
      },
      {
        label: 'DELETE /assign/{personnelId}',
        status: 'API',
        title: 'Deux paramètres de chemin',
        explanation: 'Le contrôleur lit l’identifiant de la mission et celui du militaire, puis délègue au service.',
        code: `@DeleteMapping("/{id}/assign/{personnelId}")
public MissionResponse unassign(
        @PathVariable Long id,
        @PathVariable Long personnelId) {
    return service.unassign(id, personnelId);
}`,
        source: 'web/MissionController.java · unassign()'
      },
      {
        label: 'Service · chargement',
        status: 'SERVICE',
        title: 'Retrouver la mission et la personne',
        explanation: 'Les deux entités sont chargées (404 sinon), puis la suppression de l’affectation est déléguée à l’entité Mission.',
        code: `@Override
@Transactional
public MissionResponse unassign(
        Long id, Long personnelId) {
    Mission mission = findEntity(id);
    Personnel person = personnel.findById(personnelId)
        .orElseThrow(() ->
            new ResourceNotFoundException(
                "Personnel", personnelId));
    mission.unassign(person);
    return mapper.toDetail(mission);
}`,
        source: 'service/impl/MissionServiceImpl.java · unassign()'
      },
      {
        label: 'Règle + JPA',
        status: 'MÉTIER',
        title: 'Retrait uniquement avant le démarrage',
        explanation: 'On ne retire du personnel qu’à une mission PLANIFIEE, et seulement s’il est réellement affecté. Hibernate supprime ensuite la ligne correspondante dans la table de jointure.',
        code: `public void unassign(Personnel person) {
    if (status != MissionStatus.PLANIFIEE) {
        throw new BusinessRuleException(
            "Retrait possible avant le début");
    }
    if (!assignedPersonnel.remove(person)) {
        throw new BusinessRuleException(
            "Ce personnel n'est pas affecté");
    }
}

DELETE FROM mission_personnel
WHERE mission_id = ${mission.id}
  AND personnel_id = ${person.id};`,
        source: 'domain/Mission.java · unassign()'
      }
    ]
  );
}

export function missionStartTrace(mission: MissionDetail): WorkflowTrace {
  return workflowTrace(
    'DÉMARRAGE',
    'Démarrer une mission',
    `${mission.code} · ${mission.title}`,
    [
      {
        label: 'Action Angular',
        status: 'FRONT',
        title: 'Déclencher le démarrage',
        explanation: 'Le bouton Démarrer appelle start() sans corps de requête. L’état du bouton dépend du statut : seule une mission PLANIFIEE peut démarrer.',
        code: `startMission(mission: MissionDetail): void {
  this.busy.set(true);
  this.api.start(mission.id).subscribe({
    next: detail => {
      this.notifications.success(
        'Mission démarrée : ' + detail.code);
      this.refreshDetail(detail);
      this.workflow.show(
        missionStartTrace(detail));
    },
    error: () => this.busy.set(false)
  });
}`,
        source: 'missions.component.ts · startMission()'
      },
      {
        label: 'POST /start',
        status: 'API',
        title: 'Une transition d’état dédiée',
        explanation: 'Le contrôleur expose une action explicite POST /api/missions/{id}/start plutôt qu’un PUT générique : la transition est intentionnelle.',
        code: `@PostMapping("/{id}/start")
public MissionResponse start(@PathVariable Long id) {
    return service.start(id);
}`,
        source: 'web/MissionController.java · start()'
      },
      {
        label: 'Service · transition',
        status: 'SERVICE',
        title: 'Déléguer la transition au domaine',
        explanation: 'Le service charge la mission (404 sinon) et appelle mission.start(). La règle de cycle de vie vit dans l’entité.',
        code: `@Override
@Transactional
public MissionResponse start(Long id) {
    Mission mission = findEntity(id);
    mission.start();
    return mapper.toDetail(mission);
}`,
        source: 'service/impl/MissionServiceImpl.java · start()'
      },
      {
        label: 'Règles du domaine',
        status: 'MÉTIER',
        title: 'Planifiée et au moins un affecté',
        explanation: 'Mission.start() vérifie que la mission est PLANIFIEE et qu’au moins un militaire est affecté. Elle passe le statut à EN_COURS et fixe la date de début si elle était vide.',
        code: `public void start() {
    if (status != MissionStatus.PLANIFIEE) {
        throw new BusinessRuleException(
            "Seule une mission planifiée peut démarrer");
    }
    if (assignedPersonnel.isEmpty()) {
        throw new BusinessRuleException(
            "Impossible de démarrer sans personnel");
    }
    this.status = MissionStatus.EN_COURS;
    this.startDate = startDate == null
        ? LocalDate.now() : startDate;
}`,
        source: 'domain/Mission.java · start()'
      },
      {
        label: 'JPA · UPDATE',
        status: 'JPA',
        title: 'Persister le nouveau statut',
        explanation: 'Le dirty checking émet un UPDATE de status, start_date et version. La réponse renvoie le DTO à jour que le front affiche.',
        code: `UPDATE missions
SET status = '${mission.status}',
    start_date = ${mission.startDate ? `'${mission.startDate}'` : 'NULL'},
    version = version + 1
WHERE id = ${mission.id}
  AND version = ${Math.max(mission.version - 1, 0)};`,
        source: 'domain/Mission.java · @Version'
      }
    ]
  );
}

export function missionCompleteTrace(mission: MissionDetail): WorkflowTrace {
  return workflowTrace(
    'CLÔTURE',
    'Terminer une mission',
    `${mission.code} · ${mission.title}`,
    [
      {
        label: 'Action Angular',
        status: 'FRONT',
        title: 'Clôturer depuis la fiche',
        explanation: 'Le bouton Terminer est proposé quand la mission est EN_COURS. Il appelle POST /complete et rafraîchit la fiche.',
        code: `completeMission(mission: MissionDetail): void {
  this.busy.set(true);
  this.api.complete(mission.id).subscribe({
    next: detail => {
      this.notifications.success(
        'Mission terminée : ' + detail.code);
      this.refreshDetail(detail);
      this.workflow.show(
        missionCompleteTrace(detail));
    },
    error: () => this.busy.set(false)
  });
}`,
        source: 'missions.component.ts · completeMission()'
      },
      {
        label: 'POST /complete',
        status: 'API',
        title: 'Action explicite de clôture',
        explanation: 'Comme start(), complete est une action dédiée qui exprime une transition métier.',
        code: `@PostMapping("/{id}/complete")
public MissionResponse complete(
        @PathVariable Long id) {
    return service.complete(id);
}`,
        source: 'web/MissionController.java · complete()'
      },
      {
        label: 'Service · transition',
        status: 'SERVICE',
        title: 'Charger puis terminer',
        explanation: 'Le service charge la mission (404 sinon) et délègue la transition à l’entité.',
        code: `@Override
@Transactional
public MissionResponse complete(Long id) {
    Mission mission = findEntity(id);
    mission.complete();
    return mapper.toDetail(mission);
}`,
        source: 'service/impl/MissionServiceImpl.java · complete()'
      },
      {
        label: 'Règles du domaine',
        status: 'MÉTIER',
        title: 'Seule une mission en cours peut finir',
        explanation: 'Mission.complete() exige le statut EN_COURS, passe à TERMINEE et fixe la date de fin à aujourd’hui.',
        code: `public void complete() {
    if (status != MissionStatus.EN_COURS) {
        throw new BusinessRuleException(
            "Seule une mission en cours peut être terminée");
    }
    this.status = MissionStatus.TERMINEE;
    this.endDate = LocalDate.now();
}`,
        source: 'domain/Mission.java · complete()'
      },
      {
        label: 'JPA · UPDATE',
        status: 'JPA',
        title: 'Enregistrer la fin de mission',
        explanation: 'L’UPDATE porte sur status, end_date et version. Le DTO renvoyé contient le statut TERMINEE que le front affiche dans la fiche.',
        code: `UPDATE missions
SET status = '${mission.status}',
    end_date = ${mission.endDate ? `'${mission.endDate}'` : 'NULL'},
    version = version + 1
WHERE id = ${mission.id}
  AND version = ${Math.max(mission.version - 1, 0)};`,
        source: 'domain/Mission.java · @Version'
      }
    ]
  );
}

export function missionCancelTrace(mission: MissionDetail): WorkflowTrace {
  return workflowTrace(
    'ANNULATION',
    'Annuler une mission',
    `${mission.code} · ${mission.title}`,
    [
      {
        label: 'Motif obligatoire',
        status: 'FRONT',
        title: 'Valider le motif avant l’envoi',
        explanation: 'Annuler exige un motif : le FormControl est en Validators.required. confirmCancel() bloque si le champ est vide puis envoie le motif au service.',
        code: `confirmCancel(): void {
  const target = this.cancelTarget();
  if (!target) {
    return;
  }
  if (this.cancelReason.invalid) {
    this.cancelReason.markAsTouched();
    return;
  }
  this.busy.set(true);
  this.api.cancel(
    target.id, this.cancelReason.value
  ).subscribe({
    next: detail => {
      this.notifications.success(
        'Mission annulée : ' + detail.code);
      this.refreshDetail(detail);
      this.workflow.show(
        missionCancelTrace(detail));
    }
  });
}`,
        source: 'missions.component.ts · confirmCancel()'
      },
      {
        label: 'POST /cancel',
        status: 'API',
        title: 'Le motif est un DTO validé',
        explanation: 'CancelMissionRequest impose @NotBlank et @Size(max = 500). @Valid rejette un motif vide avant d’atteindre le service.',
        code: `public record CancelMissionRequest(
    @NotBlank @Size(max = 500) String reason) {}

@PostMapping("/{id}/cancel")
public MissionResponse cancel(
        @PathVariable Long id,
        @Valid @RequestBody
        CancelMissionRequest request) {
    return service.cancel(id, request.reason());
}`,
        source: 'web/MissionController.java · cancel()'
      },
      {
        label: 'Service · règle',
        status: 'SERVICE',
        title: 'Vérifier le motif puis annuler',
        explanation: 'Le service charge la mission (404 sinon), revérifie le motif (défense en profondeur) et appelle mission.cancel() avec le texte nettoyé.',
        code: `@Override
@Transactional
public MissionResponse cancel(
        Long id, String reason) {
    Mission mission = findEntity(id);
    if (reason == null || reason.isBlank()) {
        throw new BusinessRuleException(
            "Un motif d'annulation est obligatoire");
    }
    mission.cancel(reason.trim());
    return mapper.toDetail(mission);
}`,
        source: 'service/impl/MissionServiceImpl.java · cancel()'
      },
      {
        label: 'Règles du domaine',
        status: 'MÉTIER',
        title: 'Une mission terminée ne s’annule pas',
        explanation: 'Mission.cancel() refuse une mission TERMINEE, passe le statut à ANNULEE et enregistre le motif.',
        code: `public void cancel(String reason) {
    if (status == MissionStatus.TERMINEE) {
        throw new BusinessRuleException(
            "Une mission terminée ne peut pas être annulée");
    }
    this.status = MissionStatus.ANNULEE;
    this.cancellationReason = reason;
}`,
        source: 'domain/Mission.java · cancel()'
      },
      {
        label: 'JPA · UPDATE',
        status: 'JPA',
        title: 'Persister l’annulation et son motif',
        explanation: 'L’UPDATE porte sur status, cancellation_reason et version. Le DTO renvoyé affiche le motif dans la fiche.',
        code: `UPDATE missions
SET status = '${mission.status}',
    cancellation_reason = '${mission.cancellationReason ?? ''}',
    version = version + 1
WHERE id = ${mission.id}
  AND version = ${Math.max(mission.version - 1, 0)};`,
        source: 'domain/Mission.java · @Version'
      }
    ]
  );
}
