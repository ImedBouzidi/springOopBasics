package com.military.management.dto.base;

/** DTO de sortie : uniquement les données utiles au front. */
public record BaseResponse(
        Long id,
        String code,
        String name,
        String location,
        long unitCount
) {
}
