package com.military.management.dto.personnel;

/**
 * Type demandé à la création. Le service choisit ensuite la sous-classe
 * concrète (Soldier ou Officer) : c'est une fabrique métier simple.
 */
public enum PersonnelType {
    SOLDAT,
    OFFICIER
}
