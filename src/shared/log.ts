export type LogFields = Readonly<Record<string, string | number | null>>;

export const log = (fields: LogFields): void => {
  console.log(JSON.stringify({ at: new Date().toISOString(), ...fields }));
};
