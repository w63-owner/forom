import { describe, expect, it } from "vitest"
import { isValidUsername, normalizeUsername, USERNAME_PATTERN } from "@/lib/username-validation"

describe("username-validation", () => {
  describe("USERNAME_PATTERN", () => {
    it("accepts lowercase alphanumeric", () => {
      expect(USERNAME_PATTERN.test("alice123")).toBe(true)
    })
    it("accepts underscore, hyphen, and period", () => {
      expect(USERNAME_PATTERN.test("alice_b-o.b")).toBe(true)
    })
    it("accepts uppercase (pattern is case-insensitive)", () => {
      expect(USERNAME_PATTERN.test("Alice")).toBe(true)
    })
    it("rejects less than 3 chars", () => {
      expect(USERNAME_PATTERN.test("ab")).toBe(false)
    })
    it("rejects more than 30 chars", () => {
      expect(USERNAME_PATTERN.test("a".repeat(31))).toBe(false)
    })
    it("rejects spaces", () => {
      expect(USERNAME_PATTERN.test("alice bob")).toBe(false)
    })
    it("rejects special chars like !", () => {
      expect(USERNAME_PATTERN.test("alice!")).toBe(false)
    })
    it("rejects empty string", () => {
      expect(USERNAME_PATTERN.test("")).toBe(false)
    })
  })

  describe("isValidUsername", () => {
    it("returns true for valid username", () => {
      expect(isValidUsername("alice")).toBe(true)
    })
    it("returns false for invalid username", () => {
      expect(isValidUsername("ab")).toBe(false)
    })
    it("returns false for username with SQL injection chars", () => {
      expect(isValidUsername("' OR 1=1--")).toBe(false)
    })
  })

  describe("normalizeUsername", () => {
    it("lowercases the value", () => {
      expect(normalizeUsername("Alice")).toBe("alice")
    })
    it("trims whitespace", () => {
      expect(normalizeUsername("  alice  ")).toBe("alice")
    })
    it("handles already lowercase input", () => {
      expect(normalizeUsername("alice123")).toBe("alice123")
    })
  })
})
