// Drives <Glimse /> the way a developer does, and reads what its overlay shows.
// Render it next to the components under test first, with defaultOpen for the functions that use the panel.
// A closed overlay is a tile. Open, it is a toolbar, and the Machines tool shows and hides the panel.
// The agent skill in site/src/content/docs/agent-skill.mdx gives agents the same selectors, so change it with them.

import { act, fireEvent } from "@testing-library/react";

/** Waits for React to render and for the registry to publish, which it does in a microtask. */
export async function flush(): Promise<void> {
	await act(async () => {});
}

let count = 0;

/**
 * Returns a machine id that no earlier test in the file used.
 * The page keeps one registry for the whole file.
 * A fresh id keeps the recordings, fixtures and one-time warnings of earlier tests away.
 */
export function freshId(name: string): string {
	count += 1;

	return `${name}-${count}`;
}

/** The overlay's shadow root, for what the other helpers don't read, such as focus, tooltips and the corner. */
export function overlay(): ShadowRoot {
	const root = document.querySelector("[data-glimse-root]")?.shadowRoot;

	if (!root) {
	  throw new Error("Render <Glimse /> first.");
	}

	return root;
}

function all<T extends Element = HTMLElement>(selector: string): Array<T> {
	return [...overlay().querySelectorAll<T>(selector)];
}

function one<T extends Element = HTMLElement>(selector: string): T {
	const found = overlay().querySelector<T>(selector);

	if (!found) {
	  throw new Error(`Nothing in the overlay matches ${selector}.`);
	}

	return found;
}

async function click(element: Element): Promise<void> {
	fireEvent.click(element);
	await flush();
}

async function choose(select: HTMLSelectElement, value: string): Promise<void> {
	fireEvent.change(select, { target: { value } });
	await flush();
}

/**
 * The element in the overlay that has focus, or null when the focus is outside the overlay.
 * It throws when that element is not a `kind`, such as HTMLInputElement, so a wrong element fails the test.
 */
export function focused<T extends Element>(kind: new () => T): T | null {
	const element = overlay().activeElement;

	if (element === null) {
	  return null;
	}

	// oxlint-disable-next-line @nkzw/no-instanceof -- The test names the class of the element that it expects, and jsdom has one window.
	if (!(element instanceof kind)) {
	  throw new Error(
 			`The focus is on <${element.localName}>, not on a ${kind.name}.`,
 		);
	}

	return element;
}

/** The corner button of the toolbar. It is the whole overlay while the toolbar is closed. */
export function cornerButton(): HTMLButtonElement {
	return one<HTMLButtonElement>("button[aria-expanded]");
}

/** True while the toolbar is open. */
export function isOpen(): boolean {
	return cornerButton().getAttribute("aria-expanded") === "true";
}

type Tool = "Pick a machine" | "Machines" | "Settings";

/** Clicks a tool of the open toolbar. */
export async function pressTool(name: Tool): Promise<void> {
	await click(one(`button[aria-label="${name}"]`));
}

/**
 * What the toolbar shows: the tools that are on, the controls with a dot, and the page of the panel.
 * `page` is `none` while the panel is hidden.
 */
export function toolbar() {
	return {
		on: controlLabels('[data-part="toolbar"] [aria-pressed="true"]'),
		dots: controlLabels('[data-part="toolbar"] :is(button, a):has([data-part="dot"])'),
		page: shownPage(),
	};
}

function controlLabels(selector: string): Array<string> {
	return all(selector).map((control) => control.getAttribute("aria-label") ?? "");
}

/** The page that the panel shows: `machines`, `machine` or `settings`, or `none` while the panel is hidden. */
function shownPage(): string {
	return (
		overlay()
			.querySelector('section[aria-label="Glimse"]')
			?.getAttribute("data-page") ?? "none"
	);
}

/** The text of the tooltip of a control of the toolbar, such as `Close Alt+S`. */
export function tooltip(control: "corner" | "pick" | "machines" | "settings" | "docs"): string {
	return one(`[role="tooltip"][data-for="${control}"]`).textContent ?? "";
}

/** The Back button of a machine page. The machine list and the settings page have none. */
function backButton(): HTMLButtonElement | null {
	return overlay().querySelector<HTMLButtonElement>(
		'button[aria-label="Back"]',
	);
}

/**
 * Goes to the machine list, as a developer does.
 * The Machines tool shows a hidden panel and leaves the settings page. Back leaves a machine page.
 */
async function toList(): Promise<void> {
	if (shownPage() === "none" || shownPage() === "settings") {
	  await pressTool("Machines");
	}

	const back = backButton();

	if (back) {
	  await click(back);
	}

	if (shownPage() !== "machines") {
	  throw new Error("The Machines tool and Back do not lead to the machine list.");
	}
}

/**
 * Shows an instance in the panel, as a developer picks it.
 * It goes back to the machine list and clicks the machine's row, unless the page of that machine shows already.
 * On a machine with more than one instance, it then picks the nth instance in registration order.
 * Inside another act(), React 18 shows a new page only when that act() ends, so open the page before such a step.
 */
export async function show(machineId: string, nth = 1): Promise<void> {
	if (shownMachine() !== machineId) {
		await toList();

		const row = all<HTMLButtonElement>("button[data-machine]").find(
			(found) => found.dataset.machine === machineId,
		);

		if (!row) {
		  throw new Error(`The machine list has no ${machineId}.`);
		}

		await click(row);
	}

	const instances = overlay().querySelector<HTMLSelectElement>(
		'select[aria-label="Instance"]',
	);

	if (!instances) {
		if (nth !== 1) {
		  throw new Error(
 				`${machineId} has one instance, so it has no instance ${nth}.`,
 			);
		}

		return;
	}

	const option = instances.options[nth - 1];

	if (!option) {
	  throw new Error(`${machineId} has no instance ${nth}.`);
	}

	await choose(instances, option.value);
}

/** Clicks the row of a compound or parallel state in the tree, by its key, to collapse or expand it. */
export async function toggleState(key: string): Promise<void> {
	const row = all('[role="treeitem"][aria-expanded] > [data-part="node"]').find(
		(found) => found.querySelector('[data-part="key"]')?.textContent === key,
	);

	if (!row) {
	  throw new Error(`The tree has no state ${key} with states in it.`);
	}

	await click(row);
}

type TabName = "States" | "Context" | "Events";

/** The tabs of the shown machine page: the selected tab, and the tab whose content shows. */
export function tabs() {
	return {
		selected: all('[role="tab"][aria-selected="true"]').map((tab) => tab.textContent),
		shown: all('[role="tabpanel"]:not([hidden])').map((body) => body.dataset.tab),
	};
}

/** Clicks a tab of the shown machine page. */
export async function selectTab(name: TabName): Promise<void> {
	const tab = all('[role="tab"]').find((found) => found.textContent?.startsWith(name));

	if (!tab) {
	  throw new Error(`The panel has no ${name} tab.`);
	}

	await click(tab);
}

/** Does `act` on a tab, as a developer does, and goes back to the tab that showed before. */
async function onTab<Result>(name: TabName, act: () => Promise<Result>): Promise<Result> {
	const before = one('[role="tab"][aria-selected="true"]');
	await selectTab(name);
	const result = await act();
	await click(before);

	return result;
}

/** Releases the preview of the shown instance: a click on each previewed leaf takes it out of the preview. */
async function releaseShown(): Promise<boolean> {
	const previewed = all('[data-leaf][aria-selected="true"]').map((leaf) => leaf.dataset.leaf);

	for (const leaf of previewed) {
	  await click(one(`[data-leaf="${leaf}"]`));
	}

	return previewed.length > 0;
}

type Source = "recorded" | "fixture" | "live";

/**
 * Previews leaves of an instance the way a developer does.
 * It releases the instance's preview, then clicks each leaf in the state tree.
 * Then `source` picks the context source.
 */
export async function preview(
	machineId: string,
	leaves: Array<string>,
	{ nth = 1, source }: { nth?: number; source?: Source } = {},
): Promise<void> {
	await show(machineId, nth);
	await releaseShown();
	// A click puts its leaf first, so the last leaf is clicked first.
	const clickOrder = [...leaves].reverse();

	for (const leaf of clickOrder) {
	  await click(one(`[data-leaf="${leaf}"]`));
	}

	if (source) {
	  await pickSource(source);
	}
}

/** Clicks a leaf of the shown tree. The leaf joins the instance's preview, or leaves it when it is in it already. */
export async function clickLeaf(leaf: string): Promise<void> {
	await click(one(`[data-leaf="${leaf}"]`));
}

/** Picks the source of the previewed context, in the select of the Context tab. */
export async function pickSource(source: Source): Promise<void> {
	await onTab("Context", () =>
		choose(one<HTMLSelectElement>('select[aria-label="Context source"]'), source),
	);
}

/**
 * What the Context tab offers for each source of the previewed context: `selected`, `enabled` or `disabled`.
 * The tab has a select only while the preview can use more than one source. Without it, the other sources are `disabled`.
 */
export function sources(): Record<Source, string> {
	const select = overlay().querySelector<HTMLSelectElement>(
		'select[aria-label="Context source"]',
	);

	const selected = one('[data-part="source"]').dataset.source;

	const state = (source: Source) => {
		if (source === selected) {
		  return "selected";
		}

		const option = [...(select?.options ?? [])].find((found) => found.value === source);

		return option && !option.disabled ? "enabled" : "disabled";
	};

	return { recorded: state("recorded"), fixture: state("fixture"), live: state("live") };
}

/** Each copy button of the Context tab, by its name, with the text of its tooltip, which shows the status of a copy for 2 s. */
export function copyButtons(): Array<string> {
	return all('[data-tip^="copy:"]').map(
		(host) =>
			`${host.querySelector("button")?.getAttribute("aria-label")}: ${host.querySelector('[role="tooltip"]')?.textContent}`,
	);
}

export async function release(machineId: string, nth = 1): Promise<void> {
	await show(machineId, nth);

	if (!(await releaseShown())) {
	  throw new Error(
 			`Instance ${nth} of ${machineId} has no preview to release.`,
 		);
	}
}

/**
 * Goes to the machine list and clicks Release all. The list shows it only while a preview is on.
 * On the list already, it clicks before it waits, so the click comes before the registry's next flush.
 */
export async function releaseAll(): Promise<void> {
	if (shownPage() !== "machines") {
	  await toList();
	}

	const found = all<HTMLButtonElement>("button").find(
		(candidate) =>
			candidate.querySelector('[data-part="row-label"]')?.textContent ===
			"Release all",
	);

	if (!found) {
	  throw new Error("The machine list has no Release all button.");
	}

	await click(found);
}

/** The data marks of each leaf in the shown tree, by leaf id: `recorded`, `fixture` or `none`. */
export function marks(): Record<string, Array<string>> {
	return Object.fromEntries(
		all("[data-leaf]").map((leaf) => [
			leaf.dataset.leaf,
			[...leaf.querySelectorAll<HTMLElement>("[data-kind]")].map(
				(mark) => mark.dataset.kind,
			),
		]),
	);
}

/**
 * The rows of the blocked-event log, newest first, as `EVENT ×count · instance · in leaves`, then the payload if any.
 * The instance, the leaves and the payload come from the part of the row that opens.
 */
export function blockedEvents(): Array<string> {
	return all('[data-part="log-entry"]').map((row) => {
		const text = (selector: string) => row.querySelector(selector)?.textContent;
		const repeats = text('[data-part="repeats"]');

		const leaves = [
			...row.querySelectorAll('[data-part="log-state"] > span'),
		].map((leaf) => leaf.textContent);

		return [
			repeats === undefined
				? text('[data-part="event"]')
				: `${text('[data-part="event"]')} ×${repeats.replace(/ times$/, "")}`,
			text('[data-part="log-instance"]'),
			`in ${leaves.join(", ")}`,
			text('[data-part="log-payload"]'),
		]
			.filter((part) => part !== undefined)
			.join(" · ");
	});
}

/**
 * Clicks Copy JSON or Copy context on the Context tab, and returns the text it copied and the status it showed.
 * jsdom has no clipboard and no execCommand, so the overlay copies through a textarea in its shadow root and
 * shows "Not copied. Allow clipboard access.". A MutationObserver reads the textarea before the overlay removes it.
 */
export async function copy(
	name: "Copy JSON" | "Copy context" = "Copy JSON",
): Promise<{ copied: Array<string>; status: string }> {
	const found = overlay().querySelector<HTMLButtonElement>(
		`button[aria-label="${name}"]`,
	);

	if (!found) {
	  throw new Error(`The panel has no ${name} button.`);
	}

	const copied: Array<string> = [];

	const read = (records: Array<MutationRecord>) => {
		for (const record of records) {
			for (const node of record.addedNodes) {
			  // oxlint-disable-next-line @nkzw/no-instanceof -- jsdom has one window, so the class tells the textarea apart.
			  if (node instanceof HTMLTextAreaElement) {
 				  copied.push(node.value);
 				}
			}
		}
	};

	const observer = new MutationObserver(read);
	observer.observe(overlay(), { childList: true, subtree: true });
	await onTab("Context", () => click(found));
	read(observer.takeRecords());
	observer.disconnect();

	return { copied, status: one('[role="status"]').textContent ?? "" };
}

/** The warnings under States of the shown machine page. */
export function stateWarnings(): Array<string> {
	return all('[data-part="states-warning"]').map(
		(warning) => warning.textContent ?? "",
	);
}

/** The leaves of the shown tree that are disabled, by leaf id. */
export function disabledLeaves(): Array<string> {
	return all('[data-leaf][aria-disabled="true"]').map(
		(leaf) => leaf.dataset.leaf ?? "",
	);
}

/** The machine whose page the panel shows, as the page's title gives it, or `none` on another page. */
export function shownMachine(): string {
	return (
		overlay().querySelector('[data-page="machine"] h2')?.textContent ?? "none"
	);
}

/** The name of the shown instance, such as `checkout · 1`, as the label of its state tree gives it. */
function shownName(): string | undefined {
	return overlay()
		.querySelector('[role="tree"]')
		?.getAttribute("aria-label")
		?.replace(/^States of /, "");
}

/** The key of the shown instance. Warnings name an instance by its key. */
export function shownKey(): string {
	return one("[data-instance]").dataset.instance ?? "";
}

/** The keys of the shown machine's instances, in registration order: the values of the Instance options. */
export function instanceKeys(): Array<string> {
	const picker = overlay().querySelector<HTMLSelectElement>(
		'select[aria-label="Instance"]',
	);

	return picker
		? [...picker.options].map((option) => option.value)
		: [shownKey()];
}

/**
 * Goes to the machine list and returns its rows, such as `checkout-3 · child · 2 instances · previewing`.
 * A row names the machine, then `child` when all its instances are child machines, the number of instances when
 * there is more than one, and `previewing` while one of them is previewed.
 */
export async function machines(): Promise<Array<string>> {
	await toList();

	return all("button[data-machine]").map((row) => {
		const parts = [
			row.querySelector('[data-part="row-name"]')?.textContent ?? "",
		];

		const tag = row.querySelector('[data-part="tag"]')?.textContent;

		if (tag) {
		  parts.push(tag);
		}

		const count = row.querySelector('[data-part="times"]')?.textContent;

		if (count) {
		  parts.push(count.replace(/^x/, ""));
		}

		const previewing = row
			.querySelector('[data-part="previewing"]')
			?.textContent?.replace(/^, /, "");

		if (previewing) {
		  parts.push(previewing);
		}

		return parts.join(" · ");
	});
}

/**
 * The instances that the shown machine page names, or [] on another page.
 * With more than one, they are the Instance options. `(preview)` follows an option whose instance is previewed.
 * With one, the page has no picker, and it is the name of the instance.
 */
export function instances(): Array<string> {
	const picker = overlay().querySelector<HTMLSelectElement>(
		'select[aria-label="Instance"]',
	);

	if (picker) {
	  return [...picker.options].map((option) => option.textContent ?? "");
	}

	const name = shownName();

	return name === undefined ? [] : [name];
}

/** The number of active previews, as the name of the corner button says it, or '' while none is on. */
export function previewCount(): string {
	const name = cornerButton().getAttribute("aria-label") ?? "";

	return /^Glimse, (\d+) previews? active$/.exec(name)?.[1] ?? "";
}

/** What the machine page shows about the shown instance, as one value for one toEqual. */
export function panel() {
	one("[data-instance]");
	const leaves = all("[data-leaf]");

	const pick = (test: (leaf: HTMLElement) => boolean) =>
		leaves.filter(test).map((leaf) => leaf.dataset.leaf);

	return {
		instance: shownName(),
		previewed: pick((leaf) => leaf.getAttribute("aria-selected") === "true"),
		filled: pick((leaf) => leaf.hasAttribute("data-filled")),
		// The source of the preview. No preview has none, and its context is the live one.
		source: one('[data-part="source"]').dataset.source ?? "none",
		context: all(
			'[data-part="json-row"], [data-testid="glimse-json"] summary',
		).map((row) => row.textContent),
		warning: overlay().querySelector('[data-part="warning"]')?.textContent ?? "",
	};
}
