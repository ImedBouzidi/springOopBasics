package com.military.management.domain;

/**
 * Grades militaires, du plus bas au plus haut.
 *
 * <p>Un enum est un excellent choix pour une liste fermée de valeurs :
 * le compilateur refuse une valeur inventée, et on peut y attacher des données
 * (ici le niveau hiérarchique et le libellé français).</p>
 */
public enum Rank {

    SOLDAT(1, "Soldat"),
    CAPORAL(2, "Caporal"),
    SERGENT(3, "Sergent"),
    LIEUTENANT(4, "Lieutenant"),
    CAPITAINE(5, "Capitaine"),
    COMMANDANT(6, "Commandant"),
    COLONEL(7, "Colonel"),
    GENERAL(8, "Général");

    private final int level;
    private final String label;

    Rank(int level, String label) {
        this.level = level;
        this.label = label;
    }

    public int level() {
        return level;
    }

    public String label() {
        return label;
    }

    /** Vrai si ce grade est supérieur au grade fourni. */
    public boolean isHigherThan(Rank other) {
        return other != null && this.level > other.level;
    }
}
