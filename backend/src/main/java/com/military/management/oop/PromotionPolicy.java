package com.military.management.oop;

import com.military.management.domain.Rank;

/**
 * <b>Polymorphisme</b> : plusieurs stratégies de promotion derrière un même contrat.
 *
 * <p>Le service ne sait pas quelle implémentation est utilisée. Spring injecte
 * toutes les implémentations dans une Map (nom du bean → stratégie). On peut
 * ainsi changer la règle sans toucher au code métier.</p>
 */
public interface PromotionPolicy {

    /** Nom lisible de la politique, affiché dans les réponses API. */
    String name();

    /** Calcule le grade suivant. */
    Rank nextRank(Rank current);
}
