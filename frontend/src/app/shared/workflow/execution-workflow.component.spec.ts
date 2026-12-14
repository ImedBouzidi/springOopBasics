import {
  ComponentFixture,
  TestBed,
  discardPeriodicTasks,
  fakeAsync,
  tick
} from '@angular/core/testing';
import { ExecutionWorkflowComponent } from './execution-workflow.component';
import { WorkflowTrace, workflowTrace } from './workflow.model';

const trace: WorkflowTrace = workflowTrace(
  'CRÉATION',
  'Nouvelle unité',
  '1RI · 1er Régiment',
  [
    {
      label: 'Formulaire Angular',
      status: 'FRONT',
      title: 'Valider la saisie',
      explanation: 'Le formulaire réactif bloque la soumission invalide.',
      code: 'submit(): void {\n  // …\n}',
      source: 'units.component.ts · submit()'
    },
    {
      label: 'POST signé',
      status: 'RÉSEAU',
      title: 'Envoyer la requête',
      explanation: 'L’intercepteur ajoute le jeton Bearer.',
      code: 'this.api.create(request);',
      source: 'unit.service.ts · create()'
    }
  ]
);

describe('ExecutionWorkflowComponent', () => {
  let fixture: ComponentFixture<ExecutionWorkflowComponent>;
  let component: ExecutionWorkflowComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExecutionWorkflowComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ExecutionWorkflowComponent);
    component = fixture.componentInstance;
  });

  it('ouvre la boîte de dialogue et affiche la première étape', () => {
    fixture.componentRef.setInput('trace', trace);
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBeTrue();
    expect(component.index()).toBe(0);
    expect(component.steps().length).toBe(2);
    expect(dialog.textContent).toContain('Formulaire Angular');
  });

  it('avance et recule entre les étapes', () => {
    fixture.componentRef.setInput('trace', trace);
    fixture.detectChanges();
    component.next();
    fixture.detectChanges();
    expect(component.index()).toBe(1);

    component.previous();
    fixture.detectChanges();
    expect(component.index()).toBe(0);
  });

  it('avance automatiquement après le délai d’une étape', fakeAsync(() => {
    fixture.componentRef.setInput('trace', trace);
    fixture.detectChanges();

    expect(component.index()).toBe(0);
    tick(6000);
    expect(component.index()).toBe(1);

    tick(6000);
    expect(component.playing()).toBeFalse();
    discardPeriodicTasks();
  }));

  it('met en pause puis reprend le parcours', fakeAsync(() => {
    fixture.componentRef.setInput('trace', trace);
    fixture.detectChanges();

    component.togglePlay();
    expect(component.playing()).toBeFalse();
    tick(6000);
    expect(component.index()).toBe(0);

    component.togglePlay();
    expect(component.playing()).toBeTrue();
    tick(6000);
    expect(component.index()).toBe(1);
    discardPeriodicTasks();
  }));

  it('émet closed sur le dernier bouton et à la fermeture', () => {
    fixture.componentRef.setInput('trace', trace);
    fixture.detectChanges();

    const closed = spyOn(component.closed, 'emit');
    component.goTo(1);
    component.next();
    expect(closed).toHaveBeenCalled();

    component.close();
    expect(closed).toHaveBeenCalledTimes(2);
  });

  it('remplace la trace et repart de la première étape', () => {
    fixture.componentRef.setInput('trace', trace);
    fixture.detectChanges();
    component.next();
    expect(component.index()).toBe(1);

    fixture.componentRef.setInput('trace', {
      ...trace,
      subject: '2RI · 2e Régiment'
    });
    fixture.detectChanges();
    expect(component.index()).toBe(0);
    expect(component.progress()).toBe(0);
  });

  it('replays step animations when a new trace starts at the same step', () => {
    fixture.componentRef.setInput('trace', trace);
    fixture.detectChanges();
    const firstLineKey = component.lineKey(0);

    fixture.componentRef.setInput('trace', {
      ...trace,
      subject: 'Another unit'
    });
    fixture.detectChanges();

    expect(component.index()).toBe(0);
    expect(component.lineKey(0)).not.toBe(firstLineKey);
  });
});
