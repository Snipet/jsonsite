<!--
	Appearance settings: theme, density and motion, grouped in one place because
	they are all the same kind of decision — how the site should look and move
	for this particular person.
-->
<script lang="ts">
	import {
		settings,
		SETTING_LABELS,
		type Density,
		type MotionPref,
		type Theme
	} from '$state/settings.svelte';
	import Segmented from '../ui/Segmented.svelte';

	let open = $state(false);
	let triggerEl = $state<HTMLButtonElement | null>(null);
	const s = $derived(settings.current);

	// Closing hands focus back to the trigger, so the keyboard journey resumes
	// where it left off instead of restarting from the top of the page.
	function close() {
		if (!open) return;
		open = false;
		triggerEl?.focus();
	}

	function optionsFor<T extends string>(labels: Record<T, string>) {
		return (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') close();
	}}
/>

<div class="menu-root">
	<button
		bind:this={triggerEl}
		type="button"
		class="trigger"
		aria-expanded={open}
		aria-haspopup="true"
		aria-label="Appearance settings"
		onclick={() => (open = !open)}
	>
		<svg
			viewBox="0 0 24 24"
			width="18"
			height="18"
			aria-hidden="true"
			fill="none"
			stroke="currentColor"
			stroke-width="1.8"
		>
			<circle cx="12" cy="12" r="8.5" />
			<path d="M12 3.5v17" />
			<path d="M12 3.5a8.5 8.5 0 0 1 0 17" fill="currentColor" stroke="none" />
		</svg>
	</button>

	{#if open}
		<!-- Mouse-only affordance: Escape already covers the keyboard, so the scrim
		     stays out of the tab order (its full-viewport focus ring would be
		     invisible anyway). -->
		<button type="button" class="scrim" tabindex="-1" aria-hidden="true" onclick={close}></button>
		<div class="panel">
			<div class="group">
				<span class="group__label">Theme</span>
				<Segmented
					label="Theme"
					value={s.theme}
					onchange={(v) => settings.set('theme', v as Theme)}
					size="sm"
					full
					options={optionsFor(SETTING_LABELS.theme)}
				/>
			</div>

			<div class="group">
				<span class="group__label">Density</span>
				<Segmented
					label="Density"
					value={s.density}
					onchange={(v) => settings.set('density', v as Density)}
					size="sm"
					full
					options={optionsFor(SETTING_LABELS.density)}
				/>
			</div>

			<div class="group">
				<span class="group__label">Motion</span>
				<Segmented
					label="Motion"
					value={s.motion}
					onchange={(v) => settings.set('motion', v as MotionPref)}
					size="sm"
					full
					options={optionsFor(SETTING_LABELS.motion)}
				/>
			</div>
		</div>
	{/if}
</div>

<style>
	.menu-root {
		position: relative;
	}

	.trigger {
		display: grid;
		place-items: center;
		padding: var(--space-2);
		border: var(--border);
		border-radius: var(--radius-2);
		color: var(--text-muted);
	}

	.trigger:hover {
		color: var(--text);
		border-color: var(--hairline-strong);
	}

	.scrim {
		position: fixed;
		inset: 0;
		z-index: 45;
	}

	.panel {
		position: absolute;
		inset-inline-end: 0;
		top: calc(100% + var(--space-2));
		z-index: 50;
		display: grid;
		gap: var(--space-4);
		width: min(18rem, calc(100vw - 2rem));
		padding: var(--space-4);
		background: var(--surface-raised);
		border: var(--border-strong);
		border-radius: var(--radius-3);
		box-shadow: var(--shadow-4);
	}

	.group {
		display: grid;
		gap: var(--space-2);
	}

	.group__label {
		color: var(--text-faint);
		font-size: var(--step--2);
		font-weight: 600;
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
	}
</style>
