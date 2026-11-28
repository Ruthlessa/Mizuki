// 设备页筛选与卡片渲染
// 兼容 Swup 页面切换：每次 astro:page-load 重新初始化
// 安全说明：卡片用 DOM API 构建，动态内容一律通过 textContent / 属性写入，
// 不再用 innerHTML 拼接 DOM 中的文本，避免 js/xss-through-dom。

(function () {
	let devicesData = null;
	let i18nData = null;

	// 卡片静态骨架：纯常量，不包含任何动态数据
	const CARD_TEMPLATE = `
		<a class="device-card group relative overflow-hidden rounded-xl border border-[var(--line-divider)] bg-[var(--card-bg)] transition-all duration-300 hover:border-[var(--primary)]/50 hover:shadow-md hover:shadow-black/5 dark:hover:shadow-white/5 hover:scale-[1.02] hover:-translate-y-0.5 block cursor-pointer" target="_blank" rel="noopener noreferrer">
			<div class="relative p-6 pb-0">
				<div class="flex justify-center items-center h-48 bg-gradient-to-br from-[var(--card-bg)] to-[var(--btn-regular-bg)] rounded-lg overflow-hidden relative">
					<div class="absolute inset-0 bg-[var(--primary)]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
					<img class="w-auto h-full max-h-full object-contain group-hover:scale-110 transition-all duration-500 drop-shadow-md relative z-10" loading="lazy" />
				</div>
			</div>
			<div class="p-6 pt-4 relative z-10">
				<div class="flex items-start justify-between mb-3">
					<h3 class="device-name text-lg font-bold text-black/90 dark:text-white/90 group-hover:text-[var(--primary)] transition-colors duration-300"></h3>
					<div class="p-1.5 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] opacity-0 group-hover:opacity-100 transition-opacity duration-300">
						<svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
						</svg>
					</div>
				</div>
				<div class="mb-4">
					<div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--btn-regular-bg)] text-black/70 dark:text-white/70 text-sm mb-3">
						<svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
						</svg>
						<span class="device-specs font-medium"></span>
					</div>
					<p class="device-desc text-sm text-black/60 dark:text-white/60 leading-relaxed line-clamp-2"></p>
				</div>
				<div class="flex items-center justify-between pt-3 border-t border-[var(--line-divider)] border-dashed opacity-0 group-hover:opacity-100 transition-all duration-300">
					<span class="device-view text-sm font-medium text-[var(--primary)]"></span>
					<svg class="w-5 h-5 text-[var(--primary)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>
					</svg>
				</div>
			</div>
		</a>
	`;

	/** 校验链接：只允许 http(s) 与相对路径，过滤 javascript: 等危险协议 */
	function safeUrl(value) {
		const raw = typeof value === "string" ? value.trim() : "";
		if (!raw) return "#";
		try {
			const url = new URL(raw, window.location.origin);
			if (url.protocol === "http:" || url.protocol === "https:") {
				return url.href;
			}
		} catch (e) {
			// 非法 URL 统一回退，避免异常值进入 DOM
		}
		return "#";
	}

	/** 用常量骨架创建卡片，动态文本全部通过 textContent 写入 */
	function createDeviceCard(device, index, viewDetailsText) {
		const holder = document.createElement("div");
		holder.innerHTML = CARD_TEMPLATE;
		const card = holder.firstElementChild;
		if (!card) return null;

		card.href = safeUrl(device.link);
		card.style.animationDelay = `${index * 100}ms`;

		const image = card.querySelector("img");
		if (image) {
			image.src = safeUrl(device.image);
			image.alt = String(device.name || "");
		}

		card.querySelector(".device-name").textContent = String(device.name || "");
		card.querySelector(".device-specs").textContent = String(device.specs || "");
		card.querySelector(".device-desc").textContent = String(device.description || "");
		card.querySelector(".device-view").textContent = String(viewDetailsText || "");

		return card;
	}

	function renderDevices(brand) {
		const container = document.getElementById("devices-container");
		if (!container || !devicesData || !i18nData) return;

		const devices = devicesData[brand];
		if (!devices) {
			container.replaceChildren();
			return;
		}

		const cards = devices
			.map((device, index) =>
				createDeviceCard(device, index, i18nData.viewDetails),
			)
			.filter(Boolean);
		container.replaceChildren(...cards);
	}

	function initDevicesPage() {
		const dataScript = document.getElementById("devices-data");
		const i18nScript = document.getElementById("i18n-data");

		if (!dataScript || !i18nScript) return;

		try {
			devicesData = JSON.parse(dataScript.textContent);
			i18nData = JSON.parse(i18nScript.textContent);
		} catch (e) {
			console.error("Failed to parse devices data:", e);
			return;
		}

		const filterTags = document.querySelectorAll(".filter-tag");

		filterTags.forEach((tag) => {
			tag.addEventListener("click", () => {
				filterTags.forEach((t) => t.classList.remove("active"));
				tag.classList.add("active");

				const brand = tag.dataset.brand;
				renderDevices(brand);
			});
		});
	}

	function onInit() {
		if (document.getElementById("devices-container")) {
			initDevicesPage();
		}
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", onInit);
	} else {
		onInit();
	}

	document.addEventListener("astro:page-load", onInit);
})();
