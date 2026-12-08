// Demo only: the public test accounts, also listed in the README.
// The login page shows them when the link has ?demo, so people trying the
// demo don't need to look up an email and password.

export type DemoAccount = {
  business: string;
  name: string;
  role: "Admin" | "Staff";
  email: string;
  password: string;
};

export const demoBusinesses: Record<string, string> = {
  brisvik: "Brisvik",
  liyan: "Kafé Liyan",
};

export const demoAccounts: DemoAccount[] = [
  { business: "brisvik", name: "Elsa", role: "Admin", email: "elsa@brisvik.example", password: "Elsa@Brisvik" },
  { business: "brisvik", name: "Oskar", role: "Staff", email: "oskar@brisvik.example", password: "Oskar@Brisvik" },
  { business: "liyan", name: "Maja", role: "Admin", email: "maja@kafeliyan.example", password: "Maja@KafeLiyan" },
  { business: "liyan", name: "Liam", role: "Staff", email: "liam@kafeliyan.example", password: "Liam@KafeLiyan" },
];
