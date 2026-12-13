package com.military.management.oop;

import com.military.management.domain.Rank;
import org.springframework.stereotype.Component;

/**
 * Promotion en temps de guerre : on saute un grade pour récompenser l'engagement.
 * Même contrat {@link PromotionPolicy}, comportement différent : c'est du
 * polymorphisme piloté par configuration (nom du bean).
 */
@Component("wartimePromotionPolicy")
public class WartimePromotionPolicy implements PromotionPolicy {

    @Override
    public String name() {
        return "wartime";
    }

    @Override
    public Rank nextRank(Rank current) {
        if (current == null) {
            return Rank.CAPORAL;
        }
        return switch (current) {
            case SOLDAT -> Rank.SERGENT;
            case CAPORAL -> Rank.LIEUTENANT;
            case SERGENT -> Rank.CAPITAINE;
            case LIEUTENANT -> Rank.COMMANDANT;
            case CAPITAINE -> Rank.COLONEL;
            case COMMANDANT, COLONEL, GENERAL -> Rank.GENERAL;
        };
    }
}
