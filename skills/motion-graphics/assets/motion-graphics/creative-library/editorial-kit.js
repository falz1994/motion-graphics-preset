(function installHFEditorialKit(global) {
  'use strict';

  const VERSION = '1.0.0';

  function number(value, fallback = 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function positive(value, fallback) {
    const parsed = number(value, fallback);
    return parsed > 0 ? parsed : fallback;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function attr(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }

  function fixed(value) {
    return Number(number(value).toFixed(3));
  }

  function classNames(base, extra) {
    return [base, extra].filter(Boolean).map(attr).join(' ');
  }

  function normalizePoints(points) {
    if (!Array.isArray(points) || points.length < 2) {
      throw new TypeError('connector requires at least two authored points');
    }
    return points.map((point) => ({
      x: number(point.x),
      y: number(point.y)
    }));
  }

  const svg = Object.freeze({
    grid(options = {}) {
      const width = positive(options.width, 1080);
      const height = positive(options.height, 1920);
      const step = positive(options.step, 80);
      const majorEvery = Math.max(1, Math.floor(positive(options.majorEvery, 5)));
      const minor = [];
      const major = [];

      for (let x = 0, index = 0; x <= width; x += step, index += 1) {
        (index % majorEvery === 0 ? major : minor).push(`M ${fixed(x)} 0 V ${fixed(height)}`);
      }
      for (let y = 0, index = 0; y <= height; y += step, index += 1) {
        (index % majorEvery === 0 ? major : minor).push(`M 0 ${fixed(y)} H ${fixed(width)}`);
      }

      return `<g class="${classNames('hf-editorial-grid', options.className)}" aria-hidden="true"><path class="hf-editorial-grid-minor" d="${minor.join(' ')}"></path><path class="hf-editorial-grid-major" d="${major.join(' ')}"></path></g>`;
    },

    rail(options = {}) {
      const x1 = number(options.x1);
      const x2 = number(options.x2, 100);
      const y = number(options.y);
      return `<path class="${classNames('hf-editorial-rail', options.className)}" d="M ${fixed(x1)} ${fixed(y)} H ${fixed(x2)}" data-purpose="${attr(options.purpose || 'route')}"></path>`;
    },

    bracket(options = {}) {
      const x = number(options.x);
      const y = number(options.y);
      const width = positive(options.width, 100);
      const height = positive(options.height, 40);
      const cap = clamp(positive(options.cap, 14), 1, width / 2);
      const path = `M ${fixed(x + cap)} ${fixed(y)} H ${fixed(x)} V ${fixed(y + height)} H ${fixed(x + cap)} M ${fixed(x + width - cap)} ${fixed(y)} H ${fixed(x + width)} V ${fixed(y + height)} H ${fixed(x + width - cap)}`;
      return `<path class="${classNames('hf-editorial-bracket', options.className)}" d="${path}" data-purpose="${attr(options.purpose || 'measure')}"></path>`;
    },

    connector(options = {}) {
      const points = normalizePoints(options.points);
      const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${fixed(point.x)} ${fixed(point.y)}`).join(' ');
      return `<path class="${classNames('hf-editorial-connector', options.className)}" d="${path}" data-purpose="${attr(options.purpose || 'relate')}"></path>`;
    },

    units(options = {}) {
      const count = Math.max(0, Math.floor(number(options.count)));
      const columns = Math.max(1, Math.floor(positive(options.columns, count || 1)));
      const size = positive(options.size, 40);
      const gap = Math.max(0, number(options.gap, 12));
      const originX = number(options.x);
      const originY = number(options.y);
      const symbol = attr(options.symbol || '#icon-unit');
      const unitClass = classNames('hf-editorial-unit', options.className);
      const state = attr(options.state || 'active');
      const label = options.label ? ` aria-label="${attr(options.label)}"` : ' aria-hidden="true"';
      const units = [];

      for (let index = 0; index < count; index += 1) {
        const column = index % columns;
        const row = Math.floor(index / columns);
        const x = originX + column * (size + gap);
        const y = originY + row * (size + gap);
        units.push(`<g class="${unitClass}" data-index="${index}" data-state="${state}" transform="translate(${fixed(x)} ${fixed(y)})"><use href="${symbol}" width="${fixed(size)}" height="${fixed(size)}"></use></g>`);
      }

      return `<g class="hf-editorial-units"${label}>${units.join('')}</g>`;
    }
  });

  const camera = Object.freeze({
    fit(box, frame, options = {}) {
      const authored = {
        x: number(box && box.x),
        y: number(box && box.y),
        width: positive(box && box.width, 1),
        height: positive(box && box.height, 1)
      };
      const viewport = {
        width: positive(frame && frame.width, 1080),
        height: positive(frame && frame.height, 1920)
      };
      const padding = Math.max(0, number(options.padding, 0));
      const minScale = positive(options.minScale, 0.1);
      const maxScale = Math.max(minScale, positive(options.maxScale, 8));
      const availableWidth = Math.max(1, viewport.width - padding * 2);
      const availableHeight = Math.max(1, viewport.height - padding * 2);
      const scale = clamp(
        Math.min(availableWidth / authored.width, availableHeight / authored.height),
        minScale,
        maxScale
      );
      const x = viewport.width / 2 - (authored.x + authored.width / 2) * scale;
      const y = viewport.height / 2 - (authored.y + authored.height / 2) * scale;
      return Object.freeze({ x: fixed(x), y: fixed(y), scale: fixed(scale) });
    },

    stations(stations, frame, options = {}) {
      if (!Array.isArray(stations)) {
        throw new TypeError('camera.stations expects authored station boxes');
      }
      return stations.map((station) => Object.freeze({
        id: String(station.id || ''),
        reason: String(station.reason || ''),
        ...camera.fit(station.box, frame, { ...options, ...(station.fit || {}) })
      }));
    }
  });

  function elements(targets) {
    if (typeof targets === 'string') {
      return Array.from(global.document ? global.document.querySelectorAll(targets) : []);
    }
    if (!targets) return [];
    if (Array.isArray(targets)) return targets;
    if (typeof targets.length === 'number' && !targets.nodeType) return Array.from(targets);
    return [targets];
  }

  function requireTimeline(timeline) {
    if (!timeline || typeof timeline.to !== 'function' || typeof timeline.fromTo !== 'function') {
      throw new TypeError('A GSAP-compatible paused timeline is required');
    }
    return timeline;
  }

  const motion = Object.freeze({
    phaseLabels(timeline, phases) {
      const tl = requireTimeline(timeline);
      ['build', 'demonstrate', 'resolve'].forEach((phase) => {
        if (!Number.isFinite(Number(phases && phases[phase]))) {
          throw new TypeError(`Missing deterministic phase time: ${phase}`);
        }
        tl.addLabel(phase, Number(phases[phase]));
      });
      return tl;
    },

    reveal(timeline, targets, at, options = {}) {
      const tl = requireTimeline(timeline);
      const from = {
        autoAlpha: 0,
        x: number(options.fromX),
        y: number(options.fromY, 24),
        scale: number(options.fromScale, 0.96)
      };
      const to = {
        autoAlpha: 1,
        x: number(options.toX),
        y: number(options.toY),
        scale: number(options.toScale, 1),
        duration: positive(options.duration, 0.55),
        ease: options.ease || 'power3.out',
        stagger: Math.max(0, number(options.stagger, 0))
      };
      tl.fromTo(targets, from, to, at);
      return tl;
    },

    drawPaths(timeline, targets, at, options = {}) {
      const tl = requireTimeline(timeline);
      const paths = elements(targets);
      paths.forEach((path, index) => {
        if (!path || typeof path.getTotalLength !== 'function') return;
        const length = Math.max(1, path.getTotalLength());
        tl.fromTo(path, {
          strokeDasharray: length,
          strokeDashoffset: length
        }, {
          strokeDashoffset: 0,
          duration: positive(options.duration, 0.8),
          ease: options.ease || 'power2.inOut'
        }, number(at) + index * Math.max(0, number(options.stagger, 0)));
      });
      return tl;
    },

    camera(timeline, target, poses) {
      const tl = requireTimeline(timeline);
      if (!Array.isArray(poses) || poses.length === 0) {
        throw new TypeError('motion.camera requires at least one authored pose');
      }
      poses.forEach((pose, index) => {
        const vars = {
          x: number(pose.x),
          y: number(pose.y),
          scale: positive(pose.scale, 1),
          duration: Math.max(0, number(pose.duration, index === 0 ? 0 : 0.9)),
          ease: pose.ease || 'power3.inOut'
        };
        if (index === 0 && vars.duration === 0 && typeof tl.set === 'function') {
          tl.set(target, vars, number(pose.at));
        } else {
          tl.to(target, vars, number(pose.at));
        }
      });
      return tl;
    },

    register(id, timeline) {
      const tl = requireTimeline(timeline);
      if (!global.window && !global.__timelines) global.__timelines = {};
      const host = global.window || global;
      host.__timelines = host.__timelines || {};
      host.__timelines[String(id)] = tl;
      return tl;
    }
  });

  function validateScenePlan(plan) {
    const errors = [];
    if (!plan || typeof plan !== 'object') return ['plan must be an object'];
    if (!plan.id) errors.push('id is required');
    if (!plan.message) errors.push('message is required');
    if (!plan.protagonist) errors.push('protagonist is required');
    if (!plan.visualVerb) errors.push('visualVerb is required');
    if (!plan.payoff) errors.push('payoff is required');
    if (!Array.isArray(plan.primitives) || plan.primitives.length < 3 || plan.primitives.length > 5) {
      errors.push('primitives must contain 3 to 5 semantic primitives');
    }
    ['build', 'demonstrate', 'resolve'].forEach((phase) => {
      if (!plan.phases || !plan.phases[phase] || !plan.phases[phase].action) {
        errors.push(`phases.${phase}.action is required`);
      }
    });
    if (!plan.camera || !plan.camera.mode || !Array.isArray(plan.camera.poses)) {
      errors.push('camera.mode and camera.poses are required');
    } else {
      plan.camera.poses.forEach((pose, index) => {
        if (!pose.reason) errors.push(`camera.poses[${index}].reason is required`);
      });
    }
    return errors;
  }

  global.HFEditorialKit = Object.freeze({
    version: VERSION,
    svg,
    camera,
    motion,
    validateScenePlan
  });
})(typeof window !== 'undefined' ? window : globalThis);
