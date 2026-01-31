<script lang="ts">
	import type { ReferenceRange } from '$lib/types/blood-test';

	interface DataPoint {
		date: Date;
		value: number;
		belowDetection?: boolean;
	}

	interface Props {
		testName: string;
		dataPoints: DataPoint[];
		range: ReferenceRange | null;
		unit: string;
	}

	let { testName, dataPoints, range, unit }: Props = $props();

	// Chart dimensions
	const chartWidth = 300;
	const chartHeight = 160;
	const padding = { top: 20, right: 20, bottom: 30, left: 50 };
	const innerWidth = chartWidth - padding.left - padding.right;
	const innerHeight = chartHeight - padding.top - padding.bottom;

	// Calculate Y-axis scale
	function getYScale(): { min: number; max: number } {
		if (dataPoints.length === 0) {
			return { min: 0, max: 100 };
		}

		const values = dataPoints.map((d) => d.value);
		const rangeMin = range && range.min > -Infinity ? range.min : 0;
		const rangeMax = range?.max ?? Math.max(...values);

		const dataMin = Math.min(...values);
		const dataMax = Math.max(...values);

		const yMin = Math.min(0, rangeMin, dataMin) * 0.9;
		const yMax = Math.max(rangeMax, dataMax) * 1.1;

		// Ensure we have at least some range
		if (yMax - yMin < 1) {
			return { min: yMin - 1, max: yMax + 1 };
		}

		return { min: yMin, max: yMax };
	}

	// Calculate X-axis scale (time)
	function getXScale(): { min: number; max: number } {
		if (dataPoints.length === 0) {
			const now = Date.now();
			return { min: now - 30 * 24 * 60 * 60 * 1000, max: now };
		}
		if (dataPoints.length === 1) {
			const time = dataPoints[0].date.getTime();
			const day = 24 * 60 * 60 * 1000;
			return { min: time - 7 * day, max: time + 7 * day };
		}

		const times = dataPoints.map((d) => d.date.getTime());
		const min = Math.min(...times);
		const max = Math.max(...times);
		const padding = (max - min) * 0.05;

		return { min: min - padding, max: max + padding };
	}

	// Convert value to Y coordinate
	function valueToY(value: number, yScale: { min: number; max: number }): number {
		const ratio = (value - yScale.min) / (yScale.max - yScale.min);
		return padding.top + innerHeight * (1 - ratio);
	}

	// Convert date to X coordinate
	function dateToX(date: Date, xScale: { min: number; max: number }): number {
		const time = date.getTime();
		const ratio = (time - xScale.min) / (xScale.max - xScale.min);
		return padding.left + innerWidth * ratio;
	}

	// Get point color based on value relative to range
	function getPointColor(value: number): string {
		if (!range) return '#a855f7'; // purple when no range

		const hasLowerBound = range.min > -Infinity;

		if (value > range.max) return '#ef4444'; // red - high
		if (hasLowerBound && value < range.min) return '#3b82f6'; // blue - low
		return '#22c55e'; // green - in range
	}

	// Format date for axis labels
	function formatAxisDate(date: Date): string {
		return new Intl.DateTimeFormat('en-GB', {
			day: 'numeric',
			month: 'short'
		}).format(date);
	}

	// Format Y axis value
	function formatYValue(value: number): string {
		if (value >= 1000) return (value / 1000).toFixed(1) + 'k';
		if (value >= 100) return value.toFixed(0);
		if (value >= 10) return value.toFixed(1);
		return value.toFixed(2);
	}

	// Generate path for line connecting points
	function getLinePath(points: DataPoint[], xScale: { min: number; max: number }, yScale: { min: number; max: number }): string {
		if (points.length < 2) return '';

		return points
			.map((p, i) => {
				const x = dateToX(p.date, xScale);
				const y = valueToY(p.value, yScale);
				return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
			})
			.join(' ');
	}

	// Get Y axis ticks
	function getYTicks(yScale: { min: number; max: number }): number[] {
		const range = yScale.max - yScale.min;
		const step = range / 4;
		const ticks: number[] = [];
		for (let i = 0; i <= 4; i++) {
			ticks.push(yScale.min + step * i);
		}
		return ticks;
	}

	// Get X axis ticks (dates)
	function getXTicks(xScale: { min: number; max: number }): Date[] {
		if (dataPoints.length <= 1) {
			return dataPoints.map((d) => d.date);
		}

		// Show up to 4 ticks based on data points
		const step = Math.max(1, Math.floor(dataPoints.length / 4));
		const ticks: Date[] = [];
		for (let i = 0; i < dataPoints.length; i += step) {
			ticks.push(dataPoints[i].date);
		}
		// Always include the last point
		if (ticks[ticks.length - 1]?.getTime() !== dataPoints[dataPoints.length - 1].date.getTime()) {
			ticks.push(dataPoints[dataPoints.length - 1].date);
		}
		return ticks;
	}

	// Tooltip state
	let hoveredPoint = $state<DataPoint | null>(null);
	let tooltipX = $state(0);
	let tooltipY = $state(0);

	function handlePointHover(point: DataPoint, event: MouseEvent) {
		hoveredPoint = point;
		const rect = (event.target as SVGElement).closest('svg')?.getBoundingClientRect();
		if (rect) {
			tooltipX = event.clientX - rect.left;
			tooltipY = event.clientY - rect.top;
		}
	}

	function handlePointLeave() {
		hoveredPoint = null;
	}

	// Capitalize test name for display
	function formatTestName(name: string): string {
		return name.charAt(0).toUpperCase() + name.slice(1);
	}
</script>

<div class="rounded-xl border border-gray-800 bg-gray-800/30 p-4">
	<div class="mb-2 flex items-center justify-between">
		<h3 class="text-sm font-semibold text-gray-200">{formatTestName(testName)}</h3>
		{#if unit}
			<span class="text-xs text-gray-500">({unit})</span>
		{/if}
	</div>

	{#if dataPoints.length === 0}
		<div class="flex h-40 items-center justify-center text-sm text-gray-500">
			No data available
		</div>
	{:else}
		{@const yScale = getYScale()}
		{@const xScale = getXScale()}
		{@const yTicks = getYTicks(yScale)}
		{@const xTicks = getXTicks(xScale)}

		<svg viewBox="0 0 {chartWidth} {chartHeight}" class="w-full" style="max-height: 180px;">
			<!-- Reference range band -->
			{#if range}
				{@const bandTop = valueToY(range.max, yScale)}
				{@const bandBottom = range.min > -Infinity ? valueToY(range.min, yScale) : chartHeight - padding.bottom}
				<rect
					x={padding.left}
					y={bandTop}
					width={innerWidth}
					height={bandBottom - bandTop}
					fill="#22c55e"
					fill-opacity="0.1"
				/>
				<!-- Reference range lines -->
				<line
					x1={padding.left}
					y1={bandTop}
					x2={chartWidth - padding.right}
					y2={bandTop}
					stroke="#22c55e"
					stroke-opacity="0.3"
					stroke-width="1"
					stroke-dasharray="4 2"
				/>
				{#if range.min > -Infinity}
					<line
						x1={padding.left}
						y1={bandBottom}
						x2={chartWidth - padding.right}
						y2={bandBottom}
						stroke="#22c55e"
						stroke-opacity="0.3"
						stroke-width="1"
						stroke-dasharray="4 2"
					/>
				{/if}
			{/if}

			<!-- Y-axis -->
			<line
				x1={padding.left}
				y1={padding.top}
				x2={padding.left}
				y2={chartHeight - padding.bottom}
				stroke="#374151"
				stroke-width="1"
			/>

			<!-- Y-axis ticks and labels -->
			{#each yTicks as tick (tick)}
				{@const y = valueToY(tick, yScale)}
				<line
					x1={padding.left - 4}
					y1={y}
					x2={padding.left}
					y2={y}
					stroke="#374151"
					stroke-width="1"
				/>
				<text x={padding.left - 8} y={y} text-anchor="end" dominant-baseline="middle" class="fill-gray-500 text-[9px]">
					{formatYValue(tick)}
				</text>
			{/each}

			<!-- X-axis -->
			<line
				x1={padding.left}
				y1={chartHeight - padding.bottom}
				x2={chartWidth - padding.right}
				y2={chartHeight - padding.bottom}
				stroke="#374151"
				stroke-width="1"
			/>

			<!-- X-axis ticks and labels -->
			{#each xTicks as tick (tick.getTime())}
				{@const x = dateToX(tick, xScale)}
				<line
					x1={x}
					y1={chartHeight - padding.bottom}
					x2={x}
					y2={chartHeight - padding.bottom + 4}
					stroke="#374151"
					stroke-width="1"
				/>
				<text x={x} y={chartHeight - padding.bottom + 14} text-anchor="middle" class="fill-gray-500 text-[9px]">
					{formatAxisDate(tick)}
				</text>
			{/each}

			<!-- Line connecting points -->
			{#if dataPoints.length > 1}
				<path
					d={getLinePath(dataPoints, xScale, yScale)}
					fill="none"
					stroke="#9ca3af"
					stroke-width="1.5"
					stroke-opacity="0.5"
				/>
			{/if}

			<!-- Data points -->
			{#each dataPoints as point (point.date.getTime())}
				{@const x = dateToX(point.date, xScale)}
				{@const y = valueToY(point.value, yScale)}
				{@const color = getPointColor(point.value)}
				<circle
					cx={x}
					cy={y}
					r="5"
					fill={color}
					stroke="#1f2937"
					stroke-width="2"
					class="cursor-pointer transition-all hover:r-6"
					role="button"
					tabindex="0"
					onmouseenter={(e) => handlePointHover(point, e)}
					onmouseleave={handlePointLeave}
					onfocus={(e) => handlePointHover(point, e as unknown as MouseEvent)}
					onblur={handlePointLeave}
				/>
			{/each}

			<!-- Tooltip -->
			{#if hoveredPoint}
				{@const tooltipWidth = 100}
				{@const tooltipHeight = 40}
				{@const tx = Math.min(Math.max(tooltipX, tooltipWidth / 2 + 5), chartWidth - tooltipWidth / 2 - 5)}
				{@const ty = tooltipY - tooltipHeight - 10}

				<g transform="translate({tx - tooltipWidth / 2}, {ty})">
					<rect
						width={tooltipWidth}
						height={tooltipHeight}
						rx="4"
						fill="#1f2937"
						stroke="#374151"
						stroke-width="1"
					/>
					<text x={tooltipWidth / 2} y="14" text-anchor="middle" class="fill-gray-300 text-[10px] font-medium">
						{hoveredPoint.value.toFixed(2)} {unit}
					</text>
					<text x={tooltipWidth / 2} y="28" text-anchor="middle" class="fill-gray-500 text-[9px]">
						{formatAxisDate(hoveredPoint.date)}
					</text>
				</g>
			{/if}
		</svg>

		<!-- Current value and range info -->
		{#if dataPoints.length > 0}
			{@const latest = dataPoints[dataPoints.length - 1]}
			{@const latestColor = getPointColor(latest.value)}
			<div class="mt-2 flex items-center justify-between text-xs">
				<span class="text-gray-400">Latest:</span>
				<span class="font-medium" style="color: {latestColor}">
					{latest.value.toFixed(2)} {unit}
				</span>
			</div>
			{#if range}
				<div class="mt-1 flex items-center justify-between text-xs text-gray-500">
					<span>Range:</span>
					<span>
						{range.min > -Infinity ? range.min.toFixed(1) : '<'} - {range.max.toFixed(1)}
					</span>
				</div>
			{/if}
		{/if}
	{/if}
</div>
