import { createContext } from 'react';

export const projectRowVariantIds = ['p1', 'p2', 'p3'] as const;
export type ProjectRowVariant = (typeof projectRowVariantIds)[number];

/** 값이 없으면 ProjectTrail은 이전 비교 화면에서 쓰던 행 구성을 그대로 그린다. */
export const ProjectRowVariantContext = createContext<ProjectRowVariant | undefined>(undefined);
