package com.military.management.oop;

import com.military.management.domain.Rank;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

/**
 * Promotion classique : on monte d'un grade, sans jamais dépasser Général.
 * {@code @Primary} indique à Spring l'implémentation à choisir par défaut.
 */
@Component("standardPromotionPolicy")
@Primary
public class StandardPromotionPolicy implements PromotionPolicy {

    @Override
    public String name() {
        return "standard";
    }

    @Override
    public Rank nextRank(Rank current) {
        if (current == null) {
            return Rank.SOLDAT;
        }
        return switch (current) {
            case SOLDAT -> Rank.CAPORAL;
            case CAPORAL -> Rank.SERGENT;
            case SERGENT -> Rank.LIEUTENANT;
            case LIEUTENANT -> Rank.CAPITAINE;
            case CAPITAINE -> Rank.COMMANDANT;
            case COMMANDANT -> Rank.COLONEL;
            case COLONEL, GENERAL -> Rank.GENERAL;
        };
    }
}
