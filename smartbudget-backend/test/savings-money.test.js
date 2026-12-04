import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import SavingAccount from "../src/models/SavingAccount.js";
import { creditSavingAccount, debitSavingAccount } from "../src/services/savingAccountService.js";

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

test("H-16: saving account balances do not drift", async () => {
  const { user } = await createUser();
  const account = await SavingAccount.create({ user: user._id, name: "Rainy day" });
  const args = { userId: user._id, accountId: account._id };

  await creditSavingAccount({ ...args, amount: 0.1 });
  await creditSavingAccount({ ...args, amount: 0.2 });
  assert.equal((await SavingAccount.findById(account._id)).balance, 0.3);

  // Taking out the whole balance must not fail on a fraction of a kobo.
  await debitSavingAccount({ ...args, amount: 0.3 });
  assert.equal((await SavingAccount.findById(account._id)).balance, 0);
});
