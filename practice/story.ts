import type { FieldId } from "../rules/draft.ts";
import type { Answer } from "../rules/decide.ts";
import type { Kind, PointId } from "../rules/list.ts";
import type { SourceId } from "../rules/sources.ts";

/** One made-up incident. CONTRIBUTING.md explains each part. */
export interface Story {
  title: string;
  /** One line for the list on the first page. It must not give the answers away. */
  about: string;
  /** What you know before the first message. */
  scene: string;
  you: Partial<Record<FieldId, string>>;
  messages: { at: string; from: string; text: string }[];
  expected: {
    noticed: Expect<string>;
    kind: Expect<Kind>;
    yes: PointId[];
    decision: Why & { is: Answer };
  };
  /** Things people often argue about in this incident. */
  lessons: Why[];
  /** `known` is the number of the message that tells you, from 1. 0 means nobody finds out in this story. */
  facts: { field: FieldId; known: number; value: string }[];
}
/** Without a source, it is our advice and the page says so. */
export interface Why { why: string; source?: SourceId; where?: string }
export interface Expect<T> extends Why { is: T; alsoFine?: T[] }
