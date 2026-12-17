import assert from "node:assert/strict";
import test from "node:test";
import { parseCsvRecords } from "../../lib/sources/csv-parser.mjs";

test("parses commas inside quoted fields and normalizes header names", () => {
  const records = parseCsvRecords('\uFEFFName, E-mail,Service Intent,summary\r\n"Lokesh, Rayudu",lokesh@example.com,"Website enquiry","Asked for a quote"');
  assert.equal(records.length, 1);
  assert.equal(records[0].name, "Lokesh, Rayudu");
  assert.equal(records[0].email, "lokesh@example.com");
  assert.equal(records[0].serviceIntent, "Website enquiry");
});

test("supports escaped quotes and newlines inside quoted fields", () => {
  const records = parseCsvRecords('name,email,summary\nAsha,asha@example.com,"She said ""please call""\nnext week"');
  assert.equal(records[0].summary, 'She said "please call"\nnext week');
});

test("supports phone-only records and filters rows without identity", () => {
  const records = parseCsvRecords('name,email,phone\nAsha,,9876543210\n,missing@example.com,\nRavi,ravi@example.com,');
  assert.equal(records.length, 2);
  assert.equal(records[0].phone, "9876543210");
  assert.equal(records[1].name, "Ravi");
});

test("rejects unclosed quoted fields", () => {
  assert.throws(() => parseCsvRecords('name,email\nAsha,asha@example.com\nRavi,"unfinished'), /Unclosed quoted value/);
});

test("rejects quotes embedded in unquoted values", () => {
  assert.throws(() => parseCsvRecords('name,email\nRa"vi,ravi@example.com'), /Unexpected quote/);
});

test("rejects characters after a closing quote", () => {
  assert.throws(() => parseCsvRecords('name,email\n"Asha"x,asha@example.com'), /after a quoted value/);
});

test("rejects rows with a different number of columns", () => {
  assert.throws(() => parseCsvRecords('name,email,phone\nAsha,asha@example.com'), /expected 3/);
});

test("rejects duplicate normalized headers", () => {
  assert.throws(() => parseCsvRecords('name,Email,e-mail\nAsha,asha@example.com,asha2@example.com'), /duplicate column headers/);
});

test("requires name and at least one contact column", () => {
  assert.throws(() => parseCsvRecords('name,location\nAsha,Hyderabad'), /name and at least one email or phone/);
});

test("requires a header and at least one data row", () => {
  assert.throws(() => parseCsvRecords('name,email'), /header row and at least one data row/);
});
