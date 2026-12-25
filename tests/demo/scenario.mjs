export default async function hostHandoffScenario(a, b) {
  await a.getByLabel("Your name").fill("Ana");
  await a.getByRole("button", { name: "Claim host role" }).click();
  await b.getByText("is hosting the room.").waitFor({
    timeout: 10_000,
  });
  await a.waitForTimeout(1_200);
}
