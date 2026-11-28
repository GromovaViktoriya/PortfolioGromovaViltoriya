/** One section of a project's «О проекте» panel: a heading, then paragraphs and/or a bullet list. */
export interface CaseSection { title: string; paras: string[]; list: string[] }

export const sec = (title: string, paras: string[] = [], list: string[] = []): CaseSection => ({ title, paras, list });
