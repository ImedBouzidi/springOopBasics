package com.military.management.dto.personnel;

import com.military.management.domain.Rank;

/** Résultat d'une promotion : ancien grade, nouveau grade, politique appliquée. */
public record PromotionResponse(
        PersonnelResponse personnel,
        String policy,
        Rank previousRank,
        Rank newRank
) {
}
