/** What a group carries between phones: anything `JSON.stringify` gives back as it was. */
export type Json =
  null | boolean | number | string | Json[] | { [key: string]: Json };
