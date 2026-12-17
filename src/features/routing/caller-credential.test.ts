import { describe, expect, test } from "bun:test";
import { callerCredential } from "./caller-credential";

describe("callerCredential", () => {
  test("recognizes a Claude login", () => {
    expect(callerCredential(new Headers({ authorization: "Bearer sk-ant-oat01-abc" }))).toBe("anthropic");
  });

  test("treats any other key as foreign", () => {
    expect(callerCredential(new Headers({ "x-api-key": "sk-or-abc" }))).toBe("foreign");
    expect(callerCredential(new Headers({ authorization: "Bearer sk-or-abc" }))).toBe("foreign");
  });

  test("reports no credential", () => {
    expect(callerCredential(new Headers())).toBe("none");
  });
});
