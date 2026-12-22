/** @vitest-environment jsdom */
import { afterEach, describe, expect, it } from "vitest";
import { getTenantSlugFromHostname, persistLocalTenant, withTenantQuery } from "./tenant";

function mockLocation(hostname: string, search = "") {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: {
      hostname,
      host: hostname,
      protocol: "https:",
      origin: `https://${hostname}`,
      search,
      href: `https://${hostname}/${search}`,
    },
  });
}

afterEach(() => {
  sessionStorage.clear();
  persistLocalTenant(null);
});

describe("getTenantSlugFromHostname", () => {
  it("treats univ-live.vercel.app without tenant as the main platform", () => {
    mockLocation("univ-live.vercel.app");
    expect(getTenantSlugFromHostname()).toBeNull();
  });

  it("treats univ-live.vercel.app?tenant=slug as a student site", () => {
    mockLocation("univ-live.vercel.app", "?tenant=abc-coaching");
    expect(getTenantSlugFromHostname()).toBe("abc-coaching");
  });

  it("keeps the vercel tenant after the query string is dropped", () => {
    mockLocation("univ-live.vercel.app", "?tenant=abc-coaching");
    expect(getTenantSlugFromHostname()).toBe("abc-coaching");
    mockLocation("univ-live.vercel.app", "?role=student");
    expect(getTenantSlugFromHostname()).toBe("abc-coaching");
  });

  it("reads coaching subdomains on univ.live", () => {
    mockLocation("abc-coaching.univ.live");
    expect(getTenantSlugFromHostname()).toBe("abc-coaching");
  });

  it("does not treat www.univ.live as a tenant", () => {
    mockLocation("www.univ.live");
    expect(getTenantSlugFromHostname()).toBeNull();
  });
});

describe("withTenantQuery", () => {
  it("adds tenant to login links on vercel previews", () => {
    mockLocation("univ-live.vercel.app", "?tenant=abc-coaching");
    getTenantSlugFromHostname();
    expect(withTenantQuery("/login?role=student")).toBe(
      "/login?role=student&tenant=abc-coaching"
    );
  });

  it("does not add tenant query on a real coaching subdomain", () => {
    mockLocation("abc-coaching.univ.live");
    expect(withTenantQuery("/login?role=student")).toBe("/login?role=student");
  });
});

describe("localhost query tenant", () => {
  it("persists tenant across navigations without the query", () => {
    mockLocation("localhost", "?tenant=my-coaching");
    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        hostname: "localhost",
        host: "localhost:8080",
        protocol: "http:",
        origin: "http://localhost:8080",
        search: "?tenant=my-coaching",
        href: "http://localhost:8080/?tenant=my-coaching",
      },
    });
    expect(getTenantSlugFromHostname()).toBe("my-coaching");
    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        hostname: "localhost",
        host: "localhost:8080",
        protocol: "http:",
        origin: "http://localhost:8080",
        search: "",
        href: "http://localhost:8080/login",
      },
    });
    expect(getTenantSlugFromHostname()).toBe("my-coaching");
  });
});
