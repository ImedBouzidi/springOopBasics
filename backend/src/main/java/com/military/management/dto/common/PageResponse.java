package com.military.management.dto.common;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * Enveloppe de pagination indépendante de Spring Data.
 * Le front Angular ne dépend ainsi pas des détails internes de Page<T>.
 */
public record PageResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last
) {

    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast()
        );
    }
}
