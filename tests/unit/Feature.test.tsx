import { describe, expect, it } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createMockRoom } from "@baditaflorin/mesh-common/testing";
import { Feature } from "../../src/Feature";
import { config } from "../../src/config";

describe("Feature", () => {
  it("lets a connected peer claim and release the host role", () => {
    const room = createMockRoom({ peerId: "facilitator" });
    render(<Feature room={room} config={config} />);

    expect(screen.getByText("The host role is open.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Claim host role" }));
    expect(screen.getByText("You are hosting the room.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Release for handoff" }));
    expect(screen.getByText("The host role is open.")).toBeInTheDocument();
  });

  it("shows the name of the host to the others, and opens the role when that phone is gone", () => {
    const room = createMockRoom({ peerId: "mihai" });
    room.doc.getMap("__mesh_names").set("ana", "Ana");
    room.doc.getMap("__mesh_roster").set("ana", Date.now());
    room.doc.getMap("host").set("current", { peerId: "ana", claimedAt: Date.now() });
    render(<Feature room={room} config={config} />);
    expect(screen.getByText("Ana")).toHaveClass("host-name");
    expect(screen.getByText("is hosting the room.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Claim host role" })).toBeDisabled();

    act(() => {
      room.doc.getMap("__mesh_roster").set("ana", Date.now() - 60_000);
    });
    expect(screen.getByText(/Ana’s phone does not answer/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Mihai" } });
    fireEvent.click(screen.getByRole("button", { name: "Claim host role" }));
    expect(screen.getByText("You are hosting the room.")).toBeInTheDocument();
    expect(screen.getByText("Mihai")).toHaveClass("host-name");
  });

  it("waits for a room before allowing a claim", () => {
    render(<Feature room={null} config={config} />);
    expect(screen.getByRole("button", { name: "Claim host role" })).toBeDisabled();
    expect(screen.getByText("Connecting to the room…")).toBeInTheDocument();
  });
});
