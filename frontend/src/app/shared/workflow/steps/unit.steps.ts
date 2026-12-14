import { Unit } from '../../../core/models/unit.model';
import { workflowTrace, WorkflowTrace } from '../workflow.model';

export function unitCreateTrace(unit: Unit): WorkflowTrace {
  return workflowTrace(
    'CRÉATION',
    'Nouvelle unité',
    `${unit.code} · ${unit.name}`,
    [
      {
        label: 'Formulaire Angular',
        status: 'FRONT',
        title: 'Valider et envoyer le formulaire',
        explanation: 'Le formulaire réactif bloque la soumission tant que le code, le nom, le type et la base ne sont pas valides. Le composant assemble un UnitRequest typé puis appelle le service.',
        code: `submit(): void {
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    return;
  }
  const raw = this.form.getRawValue();
  const request: UnitRequest = {
    code: '${unit.code}',
    name: '${unit.name}',
    type: '${unit.type}',
    baseId: ${unit.baseId}
  };

  this.api.create(request).subscribe({
    next: unit => {
      this.notifications.success(
        'Unité créée : ' + unit.code);
      this.load();
      this.workflow.show(trace);
    }
  });
}`,
        source: 'units.component.ts · submit()'
      },
      {
        label: 'POST /api/units',
        status: 'RÉSEAU',
        title: 'Un POST signé par l’intercepteur',
        explanation: 'UnitService envoie le DTO en JSON. authInterceptor ajoute le jeton ; errorInterceptor centralise les erreurs HTTP.',
        code: `create(request: UnitRequest): Observable<Unit> {
  return this.http.post<Unit>('/api/units', request);
}

// auth.interceptor.ts
Authorization: Bearer <jwt>

// errorInterceptor.ts
ApiError -> toast lisible`,
        source: 'unit.service.ts · intercepteurs HTTP'
      },
      {
        label: 'Contrôleur @Valid',
        status: 'API',
        title: 'Valider le DTO et répondre 201',
        explanation: '@Valid vérifie les contraintes du UnitRequest. Le contrôleur délègue au service puis renvoie 201 Created avec l’URL de la nouvelle unité.',
        code: `@PostMapping
public ResponseEntity<UnitResponse> create(
        @Valid @RequestBody UnitRequest request) {
    UnitResponse created = service.create(request);
    return ResponseEntity
        .created(URI.create(
            "/api/units/" + created.id()))
        .body(created);
}`,
        source: 'web/UnitController.java · create()'
      },
      {
        label: 'Service · règles',
        status: 'SERVICE',
        title: 'Code unique et base existante',
        explanation: 'Le service refuse un code déjà utilisé (409) et une base inconnue (404). Il construit ensuite l’entité et la persiste dans une transaction.',
        code: `@Override
@Transactional
public UnitResponse create(UnitRequest request) {
    if (units.existsByCode(request.code())) {
        throw new DuplicateResourceException(
            "code", request.code());
    }
    Base base = findBase(request.baseId());
    Unit saved = units.save(new Unit(
        request.code(),
        request.name(),
        request.type(),
        base));
    return mapper.toResponse(saved, 0, 0);
}`,
        source: 'service/impl/UnitServiceImpl.java · create()'
      },
      {
        label: 'JPA · INSERT',
        status: 'JPA',
        title: 'Écrire la ligne units',
        explanation: 'Hibernate insère l’unité et sa clé étrangère vers la base. Les compteurs d’effectif et de missions sont calculés par requête, pas stockés dans la table.',
        code: `INSERT INTO units
  (code, name, type, base_id, version)
VALUES
  ('${unit.code}', '${unit.name}',
   '${unit.type}', ${unit.baseId}, 0);

// La réponse expose aussi le nombre de personnes
// et de missions, calculé par COUNT.`,
        source: 'domain/Unit.java · UnitRepository.save()'
      },
      {
        label: 'Réponse 201 · DTO',
        status: 'RÉPONSE',
        title: 'Renvoyer l’unité créée',
        explanation: 'Le mapper produit un UnitResponse avec le libellé du type, le code et le nom de la base. Le front affiche le toast puis recharge la liste complète.',
        code: `// 201 Created — UnitResponse
{
  "id": ${unit.id},
  "code": "${unit.code}",
  "name": "${unit.name}",
  "type": "${unit.type}",
  "baseCode": "${unit.baseCode}",
  "personnelCount": 0,
  "missionCount": 0
}`,
        source: 'mapper/UnitMapper.java · UnitResponse'
      }
    ]
  );
}

export function unitReadTrace(unit: Unit): WorkflowTrace {
  return workflowTrace(
    'LECTURE',
    'Détail d’une unité',
    `${unit.code} · ${unit.name}`,
    [
      {
        label: 'Appel Angular',
        status: 'FRONT',
        title: 'Charger le détail à la demande',
        explanation: 'La liste ne contient que des projections. Le bouton Détail appelle get(id) pour obtenir la fiche complète d’une unité, sans recharger toute la page.',
        code: `readUnit(unit: Unit): void {
  this.api.get(unit.id).subscribe({
    next: detail => {
      this.notifications.info(
        detail.code + ' · ' + detail.name);
      this.workflow.show(unitReadTrace(detail));
    }
  });
}`,
        source: 'units.component.ts · readUnit()'
      },
      {
        label: 'GET /api/units/{id}',
        status: 'RÉSEAU',
        title: 'Un GET signé',
        explanation: 'Le service compose l’URL avec l’identifiant et laisse les intercepteurs gérer le jeton et les erreurs.',
        code: `get(id: number): Observable<Unit> {
  return this.http.get<Unit>(
    '/api/units/' + id);
}

// auth.interceptor.ts
Authorization: Bearer <jwt>`,
        source: 'unit.service.ts · get()'
      },
      {
        label: 'Contrôleur',
        status: 'API',
        title: 'Lire une unité par identifiant',
        explanation: 'Le contrôleur expose GET /api/units/{id}. Le service renvoie un DTO, pas l’entité.',
        code: `@GetMapping("/{id}")
public UnitResponse get(@PathVariable Long id) {
    return service.get(id);
}`,
        source: 'web/UnitController.java · get()'
      },
      {
        label: 'Service · agrégats',
        status: 'SERVICE',
        title: 'Mapper l’entité et compter les dépendances',
        explanation: 'Le service charge l’unité (404 sinon) puis demande deux COUNT : personnel et missions. Le mapper assemble un UnitResponse complet sans exposer les collections JPA.',
        code: `@Override
public UnitResponse get(Long id) {
    Unit unit = findEntity(id);
    return mapper.toResponse(
        unit,
        personnel.countByUnitId(id),
        missions.countByUnitId(id));
}

private Unit findEntity(Long id) {
    return units.findDetailedById(id)
        .orElseThrow(() ->
            new ResourceNotFoundException("Unité", id));
}`,
        source: 'service/impl/UnitServiceImpl.java · get()'
      },
      {
        label: 'Réponse 200 · DTO',
        status: 'RÉPONSE',
        title: 'Afficher les agrégats',
        explanation: 'La réponse contient le type lisible, la base et les deux compteurs. Aucune entité Hibernate ne traverse la frontière HTTP.',
        code: `// 200 OK — UnitResponse
{
  "id": ${unit.id},
  "code": "${unit.code}",
  "name": "${unit.name}",
  "typeLabel": "${unit.typeLabel}",
  "baseName": "${unit.baseName}",
  "personnelCount": ${unit.personnelCount},
  "missionCount": ${unit.missionCount}
}`,
        source: 'mapper/UnitMapper.java · toResponse()'
      }
    ]
  );
}

export function unitUpdateTrace(unit: Unit): WorkflowTrace {
  return workflowTrace(
    'MISE À JOUR',
    'Modifier une unité',
    `${unit.code} · ${unit.name}`,
    [
      {
        label: 'Formulaire édition',
        status: 'FRONT',
        title: 'Figer le code, modifier le reste',
        explanation: 'Le code identifie l’unité et ne change pas. Le formulaire préremplit le nom, le type et la base, puis envoie un UnitUpdateRequest.',
        code: `openEdit(unit: Unit): void {
  this.editingId.set(unit.id);
  this.form.reset({
    code: unit.code,
    name: unit.name,
    type: unit.type,
    baseId: unit.baseId
  });
  this.form.controls.code.disable();
  this.formOpen.set(true);
}

const request: UnitUpdateRequest = {
  name: '${unit.name}',
  type: '${unit.type}',
  baseId: ${unit.baseId}
};
this.api.update(id, request).subscribe(...);`,
        source: 'units.component.ts · openEdit() · submit()'
      },
      {
        label: 'PUT /api/units/{id}',
        status: 'RÉSEAU',
        title: 'Remplacer les champs modifiables',
        explanation: 'Le PUT porte l’identifiant dans l’URL. authInterceptor signe la requête et errorInterceptor affiche les erreurs de validation.',
        code: `update(id: number, request: UnitUpdateRequest) {
  return this.http.put<Unit>(
    '/api/units/' + id, request);
}

Authorization: Bearer <jwt>`,
        source: 'unit.service.ts · update()'
      },
      {
        label: 'Contrôleur @Valid',
        status: 'API',
        title: 'Revalider le DTO',
        explanation: 'Le contrôleur valide UnitUpdateRequest avant d’appeler le service. Le code n’est pas dans ce DTO : il est immuable.',
        code: `@PutMapping("/{id}")
public UnitResponse update(
        @PathVariable Long id,
        @Valid @RequestBody
        UnitUpdateRequest request) {
    return service.update(id, request);
}`,
        source: 'web/UnitController.java · update()'
      },
      {
        label: 'Service · domaine',
        status: 'SERVICE',
        title: 'Déléguer les changements à l’entité',
        explanation: 'Le service recharge l’unité et la base (404 sinon), puis appelle rename(), changeType() et moveTo(). Les setters ne sont pas exposés : le domaine garde ses invariants.',
        code: `@Override
@Transactional
public UnitResponse update(
        Long id, UnitUpdateRequest request) {
    Unit unit = findEntity(id);
    Base base = findBase(request.baseId());
    unit.rename(request.name());
    unit.changeType(request.type());
    unit.moveTo(base);
    return mapper.toResponse(
        unit,
        personnel.countByUnitId(id),
        missions.countByUnitId(id));
}`,
        source: 'service/impl/UnitServiceImpl.java · update()'
      },
      {
        label: 'JPA · dirty checking',
        status: 'JPA',
        title: 'Un UPDATE au commit',
        explanation: 'L’entité est managée. Hibernate compare l’état chargé et l’état modifié, puis émet un UPDATE avec incrément de version. Aucun save() explicite.',
        code: `UPDATE units
SET name = '${unit.name}',
    type = '${unit.type}',
    base_id = ${unit.baseId},
    version = version + 1
WHERE id = ${unit.id};

// Le DTO renvoyé porte les nouveaux compteurs.`,
        source: 'domain/Unit.java · @Version'
      }
    ]
  );
}

export function unitDeleteTrace(unit: Unit): WorkflowTrace {
  return workflowTrace(
    'SUPPRESSION',
    'Supprimer une unité',
    `${unit.code} · ${unit.name}`,
    [
      {
        label: 'Confirmation',
        status: 'FRONT',
        title: 'Confirmer avant de supprimer',
        explanation: 'La suppression passe par une modale de confirmation. confirmDelete() appelle le service avec l’identifiant de l’unité ciblée.',
        code: `confirmDelete(): void {
  const target = this.deleteTarget();
  if (!target) {
    return;
  }
  this.deleting.set(true);
  this.api.delete(target.id).subscribe({
    next: () => {
      this.notifications.success(
        'Unité supprimée : ' + target.code);
      this.load();
      this.workflow.show(trace);
    },
    error: () => this.deleting.set(false)
  });
}`,
        source: 'units.component.ts · confirmDelete()'
      },
      {
        label: 'DELETE 204',
        status: 'API',
        title: 'Supprimer côté HTTP',
        explanation: 'Le contrôleur répond 204 No Content en cas de succès. Aucun corps n’est renvoyé.',
        code: `@DeleteMapping("/{id}")
@ResponseStatus(HttpStatus.NO_CONTENT)
public void delete(@PathVariable Long id) {
    service.delete(id);
}`,
        source: 'web/UnitController.java · delete()'
      },
      {
        label: 'Service · garde métier',
        status: 'SERVICE',
        title: 'Refuser une unité non vide',
        explanation: 'Une unité qui contient du personnel ou des missions ne peut pas être supprimée. Le service compte les dépendances et lève une BusinessRuleException avant toute suppression.',
        code: `@Override
@Transactional
public void delete(Long id) {
    Unit unit = findEntity(id);
    if (personnel.countByUnitId(id) > 0
            || missions.countByUnitId(id) > 0) {
        throw new BusinessRuleException(
            "Impossible de supprimer une unité "
            + "qui contient du personnel "
            + "ou des missions");
    }
    units.delete(unit);
}`,
        source: 'service/impl/UnitServiceImpl.java · delete()'
      },
      {
        label: 'JPA · DELETE',
        status: 'JPA',
        title: 'Supprimer la ligne units',
        explanation: 'L’unité est vide, donc aucune clé étrangère ne la référence. Hibernate supprime la ligne et la transaction valide l’opération.',
        code: `DELETE FROM units
WHERE id = ${unit.id};

-- Les compteurs ont été vérifiés avant :
-- personnel = 0 et missions = 0.`,
        source: 'domain/Unit.java · UnitRepository.delete()'
      }
    ]
  );
}
