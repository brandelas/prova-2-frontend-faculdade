/** Marca ou desmarca um curso na lista de selecionados, sem mutar o array original. */
export function toggleCourse(selectedIds: number[], courseId: number): number[] {
    if (selectedIds.includes(courseId)) {
        return selectedIds.filter((id) => id !== courseId)
    }

    return [...selectedIds, courseId]
}

/** Diferença entre o que estava salvo e o que está marcado: o que associar e o que desassociar. */
export function diffSelection(savedIds: number[], selectedIds: number[]): { toAttach: number[]; toDetach: number[] } {
    return {
        toAttach: selectedIds.filter((id) => !savedIds.includes(id)),
        toDetach: savedIds.filter((id) => !selectedIds.includes(id))
    }
}
