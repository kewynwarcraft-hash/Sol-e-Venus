/*
 * SOL & VÊNUS — O FRAGMENTO DE LUZ
 * Versão 1.4.8: botão Tentar Novamente usa interface HTML nativa e reinicia a fase de forma confiável.
 *
 * Sol, Vênus e Bob usam atlases pixel art dedicados, com quadros alinhados em spritesheets 4×2.
 * A música de fundo é uma composição instrumental sintetizada para este projeto.
 */

const GAME_WIDTH = 480;
const GAME_HEIGHT = 270;

function isTouchDevice() {
  return typeof window !== 'undefined' && (
    (typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 0) ||
    'ontouchstart' in window
  );
}


// Carrega os atlases de personagens uma única vez no MenuScene.
function preloadHeroAtlases(scene) {
  if (!scene.textures.exists('sol-sprites')) {
    scene.load.spritesheet('sol-sprites', 'assets/characters/sol-sprites.png', { frameWidth: 128, frameHeight: 144 });
  }
  if (!scene.textures.exists('sol-back-sprites')) {
    scene.load.spritesheet('sol-back-sprites', 'assets/characters/sol-back-sprites.png', { frameWidth: 128, frameHeight: 144 });
  }
  if (!scene.textures.exists('sol-back-revealed-sprites')) {
    scene.load.spritesheet('sol-back-revealed-sprites', 'assets/characters/sol-back-revealed-sprites.png', { frameWidth: 128, frameHeight: 144 });
  }
  if (!scene.textures.exists('venus-sprites')) {
    scene.load.spritesheet('venus-sprites', 'assets/characters/venus-sprites.png', { frameWidth: 128, frameHeight: 144 });
  }
  if (!scene.textures.exists('bob-sprites')) {
    scene.load.spritesheet('bob-sprites', 'assets/characters/bob-sprites.png', { frameWidth: 128, frameHeight: 144 });
  }
}

function createHeroSpriteObjects(scene) {
  if (!scene.textures.exists('sol-sprites') || !scene.textures.exists('venus-sprites')) return;
  const makeActor = (key, texture, depth, shadowWidth, shadowHeight, visible = true) => {
    const sprite = scene.add.sprite(-100, -100, texture, 0).setOrigin(0.5, 1).setDepth(depth).setVisible(visible);
    const shadow = scene.add.ellipse(-100, -100, shadowWidth, shadowHeight, 0x090b13, 0.38)
      .setDepth(depth - 0.25).setVisible(false);
    sprite._groundShadow = shadow;
    return sprite;
  };
  scene.heroSprites = {
    sol: makeActor('sol', 'sol-sprites', 3, 25, 6),
    venus: makeActor('venus', 'venus-sprites', 3, 26, 6),
    bob: scene.textures.exists('bob-sprites') ? makeActor('bob', 'bob-sprites', 4, 34, 7, false) : null
  };
}

// Os sprites mantêm a âncora dos pés na superfície. Uma sombra oval discreta
// acompanha cada personagem para dar contato visual com neve, trilha e chão.
function placeActorSprite(sprite, x, y, scale = 1, frame = 0, alpha = 1, flipX = false) {
  if (!sprite || !sprite.active) return;
  sprite.setFrame(frame);
  sprite.setFlipX(!!flipX);
  const footX = Math.round(x + 13 * scale);
  const footY = Math.round(y + 36 * scale);
  sprite.setPosition(footX, footY);
  sprite.setScale(0.29 * scale);
  sprite.setAlpha(Math.max(0.25, Math.min(1, alpha)));
  sprite.setVisible(true);
  if (sprite._groundShadow?.active) {
    sprite._groundShadow.setPosition(footX, footY + 1).setScale(scale, scale).setAlpha(0.34).setVisible(true);
  }
}

function syncSolSprite(scene, x, y, scale = 1, brightness = 1, moving = false, walkTime = 0, reveal = false, attacking = false, backFacing = false, facing = 1) {
  const sprite = scene.heroSprites?.sol;
  if (!sprite || !sprite.active) return;
  const alpha = brightness < 0.43 ? Math.max(0.38, brightness + 0.35) : 1;
  // Quando o jogador sobe no cenário, Sol vira de costas e usa os dois quadros
  // traseiros: a capa e o emblema solar ficam visíveis durante a caminhada.
  if (backFacing) {
    // Antes da terceira fase, Sol ainda usa o capuz. Depois da revelação,
    // a caminhada de costas mantém o cabelo visível e não recria o capuz.
    const rearTexture = reveal ? 'sol-back-revealed-sprites' : 'sol-back-sprites';
    if (scene.textures.exists(rearTexture)) {
      if (sprite.texture.key !== rearTexture) sprite.setTexture(rearTexture, 0);
      const frame = moving ? (Math.floor(walkTime * 4) % 2) : 0;
      placeActorSprite(sprite, x, y, scale, frame, alpha, false);
      return;
    }
  }
  if (sprite.texture.key !== 'sol-sprites') sprite.setTexture('sol-sprites', 0);
  const frame = reveal ? 7 : (brightness < 0.43 ? 6 : (attacking ? 3 : (moving ? (Math.floor(walkTime * 4) % 2 ? 1 : 2) : 0)));
  placeActorSprite(sprite, x, y, scale, frame, alpha, facing < 0);
}

function syncVenusSprite(scene, x, y, scale = 1, dressed = true, moving = false, walkTime = 0, staffAttack = false) {
  if (!scene.heroSprites?.venus) return;
  const frame = dressed
    ? (staffAttack ? 2 : (moving ? (Math.floor(walkTime * 3.5) % 2 ? 1 : 0) : 0))
    : (staffAttack ? 7 : 4);
  placeActorSprite(scene.heroSprites.venus, x, y, scale, frame, 1);
}

// Bob tem quadros próprios: 0 alerta, 1 caminhada, 2 corrida, 3 sentado,
// 4 latido, 5 mordida/ataque, 6 carinho e 7 dormindo dentro do selo.
function syncBobSprite(scene, x, y, scale = 1, frame = 0, alpha = 1) {
  const sprite = scene.heroSprites?.bob;
  if (!sprite || !sprite.active) return;
  sprite.setFrame(frame);
  const footX = Math.round(x + 20 * scale);
  const footY = Math.round(y + 31 * scale);
  sprite.setPosition(footX, footY);
  sprite.setScale(0.30 * scale);
  sprite.setAlpha(Math.max(0.25, Math.min(1, alpha)));
  sprite.setVisible(true);
  if (sprite._groundShadow?.active) {
    sprite._groundShadow.setPosition(footX, footY + 1).setScale(scale, scale).setAlpha(0.36).setVisible(true);
  }
}

// Navegação em HTML nativo: os botões não dependem do hit-testing do canvas do Phaser.
// Isso evita o clique ficar preso na camada gráfica em Safari, Chromium e telas touch.
function getGameOverlay() {
  return typeof document !== 'undefined' ? document.getElementById('game-ui-layer') : null;
}

function getSceneKey(scene) {
  return scene?.sys?.settings?.key || scene?.scene?.key || '';
}

function hideGameOverlay(ownerScene = null) {
  const root = getGameOverlay();
  const state = typeof window !== 'undefined' ? window.__svGameOverlayState : null;
  if (ownerScene && root?.dataset.owner && root.dataset.owner !== getSceneKey(ownerScene)) return;
  if (typeof window !== 'undefined' && (!ownerScene || !state || state.ownerScene === ownerScene)) {
    window.__svGameOverlayState = null;
  }
  if (!root) return;
  root.classList.remove('is-visible');
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '';
  root.dataset.owner = '';
}

function showChapterOverlay(scene) {
  const root = getGameOverlay();
  if (!root) return;
  const descriptions = [
    ['PRÓLOGO', 'A origem da jornada', '☀'],
    ['01 · CONHECER', 'Reino de Gelo', '❄'],
    ['02 · APENAS EU', 'Floresta dos Sussurros', '🌿'],
    ['03 · SE ENCONTRANDO', 'O deserto sem areia', '✦'],
    ['04 · CONFIAR?', 'Espaço profundo', '☾'],
    ['05 · O NÚCLEO', 'O coração de Vênus', '♡']
  ];
  root.dataset.owner = getSceneKey(scene);
  if (typeof window !== 'undefined') window.__svGameOverlayState = { mode: 'chapters', ownerScene: scene };
  root.innerHTML = `
    <div class="sv-overlay-backdrop sv-chapter-backdrop">
      <section class="sv-overlay-panel sv-chapters-panel" role="dialog" aria-modal="true" aria-labelledby="sv-chapters-title">
        <div class="sv-overlay-heading"><span class="sv-heading-flourish">✦</span><h2 id="sv-chapters-title">Escolha um capítulo</h2><span class="sv-heading-flourish">✦</span></div>
        <p class="sv-overlay-subtitle">Retome uma lembrança ou teste qualquer parte da jornada.</p>
        <div class="sv-chapter-grid">
          ${descriptions.map((item, index) => `
            <button class="sv-chapter-card" type="button" data-chapter="${index}" data-scene="${scene.chapters[index].scene}" aria-label="Abrir ${item[0]} — ${item[1]}">
              <span class="sv-chapter-symbol" aria-hidden="true">${item[2]}</span>
              <strong>${item[0]}</strong><small>${item[1]}</small><span class="sv-chapter-open">JOGAR ▶</span>
            </button>`).join('')}
        </div>
        <div class="sv-overlay-footer"><span>Use 1–6 no teclado ou toque em um cartão.</span><button class="sv-ui-button sv-back-button" type="button" data-action="back">← VOLTAR AO MENU</button></div>
      </section>
    </div>`;
  root.classList.add('is-visible');
  root.setAttribute('aria-hidden', 'false');
  root.querySelectorAll('[data-chapter]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      // Resolve pelo identificador real da cena, não pela posição visual do cartão.
      const chapter = scene.chapters.find((item) => item.scene === button.dataset.scene);
      if (chapter) scene.launchChapter(chapter);
    });
  });
  root.querySelector('[data-action="back"]')?.addEventListener('click', (event) => {
    event.preventDefault(); event.stopPropagation(); scene.returnToMenu();
  });
}

function resumePausedGameplay(scene) {
  if (!scene || !scene.scene) return;
  hideGameOverlay(scene);
  const key = getSceneKey(scene);
  // ScenePlugin.resume() na própria cena pausada mantém o estado exato do jogo.
  scene.scene.resume(key);
}

function restartCurrentScene(scene) {
  if (!scene || !scene.scene || scene._svRestartPending) return false;
  scene._svRestartPending = true;
  const sceneKey = getSceneKey(scene);
  hideGameOverlay(scene);

  if (typeof window !== 'undefined') {
    window.__svNavigationInFlight = null;
    window.__svGameOverlayState = null;
  }

  // Aguarda o evento de clique terminar antes de solicitar o restart ao Phaser.
  // Assim o botão HTML não disputa o mesmo frame com os eventos de input do canvas.
  const restart = () => {
    try {
      scene.scene.restart();
    } catch (error) {
      console.error('[Sol & Vênus] Restart da cena falhou; tentando pelo SceneManager:', error);
      try {
        gameInstance.scene.stop(sceneKey);
        gameInstance.scene.start(sceneKey);
      } catch (fallbackError) {
        scene._svRestartPending = false;
        console.error('[Sol & Vênus] Não foi possível reiniciar a fase:', fallbackError);
      }
    }
  };

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => window.setTimeout(restart, 0));
  } else {
    setTimeout(restart, 0);
  }
  return true;
}

function showDefeatOverlay(scene) {
  const root = getGameOverlay();
  if (!root) return false;
  root.dataset.owner = getSceneKey(scene);
  if (typeof window !== 'undefined') {
    window.__svGameOverlayState = { mode: 'defeat', ownerScene: scene };
  }
  root.innerHTML = `
    <div class="sv-overlay-backdrop sv-defeat-backdrop">
      <section class="sv-overlay-panel sv-defeat-panel" role="dialog" aria-modal="true" aria-labelledby="sv-defeat-title">
        <div class="sv-overlay-heading"><span class="sv-heading-flourish">☼</span><h2 id="sv-defeat-title">A luz oscilou</h2><span class="sv-heading-flourish">☼</span></div>
        <p class="sv-overlay-subtitle">O fragmento precisa recuperar o fôlego.<br>Tente novamente, com calma.</p>
        <div class="sv-defeat-actions">
          <button class="sv-ui-button sv-primary-button" type="button" data-action="retry">↻ TENTAR NOVAMENTE</button>
        </div>
      </section>
    </div>`;
  root.classList.add('is-visible');
  root.setAttribute('aria-hidden', 'false');

  const retryButton = root.querySelector('[data-action="retry"]');
  retryButton?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    restartCurrentScene(scene);
  }, { once: true });

  // Se a fase for reiniciada por outra ação, a camada de derrota não pode ficar presa.
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => hideGameOverlay(scene));
  return true;
}

function showPauseOverlay(scene) {
  const root = getGameOverlay();
  if (!root) return;
  root.dataset.owner = getSceneKey(scene);
  if (typeof window !== 'undefined') window.__svGameOverlayState = { mode: 'pause', ownerScene: scene };
  root.innerHTML = `
    <div class="sv-overlay-backdrop sv-pause-backdrop">
      <section class="sv-overlay-panel sv-pause-panel" role="dialog" aria-modal="true" aria-labelledby="sv-pause-title">
        <div class="sv-overlay-heading"><span class="sv-heading-flourish">☼</span><h2 id="sv-pause-title">Jornada pausada</h2><span class="sv-heading-flourish">☼</span></div>
        <p class="sv-overlay-subtitle">Você pode continuar de onde parou.</p>
        <div class="sv-pause-actions">
          <button class="sv-ui-button sv-primary-button" type="button" data-action="resume">▶ CONTINUAR JOGANDO</button>
          <button class="sv-ui-button" type="button" data-action="menu">⌂ MENU PRINCIPAL</button>
        </div>
        <p class="sv-pause-hint">ESC fecha · 1 continuar · 2 menu</p>
      </section>
    </div>`;
  root.classList.add('is-visible');
  root.setAttribute('aria-hidden', 'false');
  root.querySelector('[data-action="resume"]')?.addEventListener('click', (event) => {
    event.preventDefault(); event.stopPropagation(); resumePausedGameplay(scene);
  });
  root.querySelector('[data-action="menu"]')?.addEventListener('click', (event) => {
    event.preventDefault(); event.stopPropagation(); returnToMainMenu(scene);
  });
}

// Uma composição instrumental própria: piano suave, pad quente e textura lo-fi discreta.
(function installBackgroundMusic() {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
  const audioProbe = document.createElement('audio');
  const supportsOgg = !!audioProbe.canPlayType && audioProbe.canPlayType('audio/ogg; codecs=\"vorbis\"') !== '';
  const audio = new Audio(supportsOgg ? 'assets/audio/sol-venus-lofi-original.ogg' : 'assets/audio/sol-venus-lofi-original.mp3');
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0.20;
  let enabled = true;
  let hasGesture = false;
  const toggleButtons = Array.from(document.querySelectorAll('#music-toggle, #music-toggle-mobile'));
  const paintButton = () => {
    toggleButtons.forEach((button) => {
      button.textContent = button.id === 'music-toggle-mobile'
        ? (enabled ? '♫' : '♪')
        : (enabled ? '♫ MÚSICA: LIGADA' : '♫ MÚSICA: DESLIGADA');
      button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    });
  };
  const start = () => {
    hasGesture = true;
    if (!enabled || !audio.paused) return;
    audio.play().catch(() => { /* Safari pode exigir novo gesto; o próximo toque tenta novamente. */ });
  };
  const toggle = () => {
    enabled = !enabled;
    if (enabled) { if (hasGesture) start(); }
    else audio.pause();
    paintButton();
  };
  window.addEventListener('pointerdown', start, { capture: true });
  window.addEventListener('keydown', start, { capture: true });
  toggleButtons.forEach((button) => button.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); toggle(); }));
  window.addEventListener('keydown', (event) => {
    if ((event.key || '').toLowerCase() === 'm' && !event.repeat) { event.preventDefault(); toggle(); }
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else if (enabled && hasGesture) audio.play().catch(() => {});
  });
  paintButton();
  window.solVenusMusic = { audio, toggle, setVolume: value => { audio.volume = Math.max(0, Math.min(0.45, value)); } };
})();


// Menu compacto apenas em dispositivos com toque. Em computadores, ESC abre a pausa;
// em celulares/tablets, o ícone no canto superior direito cumpre a mesma função.
function addSceneMenuButton(scene) {
  if (!isTouchDevice() || scene._sceneMenuButtonAdded) return;
  scene._sceneMenuButtonAdded = true;

  const x = 458;
  const y = 17;
  const bg = scene.add.graphics().setDepth(110);
  bg.fillStyle(0x241b32, 0.9);
  bg.fillRoundedRect(x - 13, y - 12, 26, 24, 5);
  bg.lineStyle(1, 0xffd783, 0.88);
  bg.strokeRoundedRect(x - 13, y - 12, 26, 24, 5);
  scene.add.text(x, y, '☰', {
    fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '13px',
    color: '#fff0d0', fontStyle: 'bold'
  }).setOrigin(0.5).setDepth(111);
  const hit = scene.add.rectangle(x, y, 34, 32, 0xffffff, 0.001)
    .setDepth(112).setInteractive({ useHandCursor: true });
  hit.on('pointerdown', (pointer, localX, localY, event) => {
    event?.stopPropagation?.();
    openPauseMenu(scene);
  });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene._sceneMenuButtonAdded = false;
  });
}

// Abre a pausa sem destruir o estado da fase. O jogador pode continuar,
// escolher outro capítulo ou retornar ao menu principal.
function openPauseMenu(scene) {
  if (!scene || !scene.scene) return;
  const key = getSceneKey(scene);
  const overlayState = typeof window !== 'undefined' ? window.__svGameOverlayState : null;
  if (overlayState) return;
  if (!['IntroScene', 'FirstStageScene', 'SecondStageScene', 'ThirdStageScene', 'FourthStageScene', 'FifthStageScene'].includes(key)) return;
  // A pausa é um overlay HTML sobre a própria cena, não uma segunda Scene Phaser.
  // Assim, a navegação sempre parte da fase pausada e não deixa cenas órfãs no stack.
  scene.scene.pause(key);
  showPauseOverlay(scene);
}

const PALETTE = {
  ink: 0x09091d,
  night: 0x17112f,
  deepPurple: 0x32204e,
  purple: 0x704a91,
  lavender: 0xb58ad0,
  pink: 0xf08eb6,
  peach: 0xffc29e,
  gold: 0xffcb65,
  paleGold: 0xffe7a8,
  cream: 0xfff1d0,
  green: 0x527f68,
  darkGreen: 0x294c48,
  brown: 0x8a4c2e,
  darkBrown: 0x4a2929,
  skin: 0xb97858,
  hair: 0x211825,
  blue: 0x6d9fc4,
  white: 0xf7e9d1
};

function rect(g, x, y, w, h, color, alpha = 1) {
  g.fillStyle(color, alpha);
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function line(g, x1, y1, x2, y2, color, width = 1, alpha = 1) {
  g.lineStyle(width, color, alpha);
  g.beginPath();
  g.moveTo(Math.round(x1), Math.round(y1));
  g.lineTo(Math.round(x2), Math.round(y2));
  g.strokePath();
}

function panel(scene, x, y, w, h, alpha = 0.94) {
  const g = scene.add.graphics();
  // Moldura de madeira escura com filete de latão: contraste alto para o texto.
  rect(g, x - 2, y - 2, w + 4, h + 4, 0x211923, alpha);
  rect(g, x, y, w, h, 0x6f4d43, alpha);
  rect(g, x + 2, y + 2, w - 4, h - 4, 0x3c2d35, alpha);
  rect(g, x + 4, y + 4, w - 8, 3, 0x65444a, alpha * 0.72);
  line(g, x, y, x + w, y, 0xffe0a0, 2, 0.98);
  line(g, x, y + h, x + w, y + h, 0x9b7057, 2, 0.98);
  line(g, x, y, x, y + h, 0xd9ae70, 1, 0.88);
  line(g, x + w, y, x + w, y + h, 0xd9ae70, 1, 0.88);
  // Pequenos rebites dourados nos cantos.
  rect(g, x + 4, y + 4, 3, 3, PALETTE.paleGold);
  rect(g, x + w - 7, y + 4, 3, 3, PALETTE.paleGold);
  rect(g, x + 4, y + h - 7, 3, 3, 0xc89a62);
  rect(g, x + w - 7, y + h - 7, 3, 3, 0xc89a62);
  return g;
}

function preloadBackground(scene, key) {
  if (!scene.textures.exists(key)) scene.load.image(key, `assets/${key}.png`);
}

function placeBackground(scene, key, tint = 0xffffff, alpha = 1) {
  if (!scene.backgroundImage) {
    scene.backgroundImage = scene.add.image(0, 0, key)
      .setOrigin(0, 0)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(-30);
  } else {
    scene.backgroundImage.setTexture(key).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
  }
  scene.backgroundImage.setTint(tint).setAlpha(alpha);
  return scene.backgroundImage;
}

function drawStars(g, seed = 1, dim = false) {
  // Pontos fixos para que cada tela mantenha uma composição consistente.
  let value = seed;
  const rand = () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
  for (let i = 0; i < 72; i++) {
    const x = Math.floor(rand() * GAME_WIDTH);
    const y = Math.floor(rand() * 176);
    const s = rand() > 0.82 ? 2 : 1;
    rect(g, x, y, s, s, dim ? 0x8b76a8 : 0xffe5b1, dim ? 0.45 : 0.75);
  }
}

function drawSky(g, mode = 'cosmic', seed = 4) {
  const bands = mode === 'dark'
    ? [0x09091d, 0x11102a, 0x1b1433, 0x28183d]
    : [0x100d2b, 0x21123b, 0x421f55, 0x77365f, 0xb35b72];
  const bandH = Math.ceil(188 / bands.length);
  bands.forEach((c, i) => rect(g, 0, i * bandH, GAME_WIDTH, bandH + 1, c));
  drawStars(g, seed, mode === 'dark');
  // Nebulosas em blocos para preservar a estética pixel art.
  for (let i = 0; i < 18; i++) {
    const x = (i * 47 + seed * 13) % GAME_WIDTH;
    const y = 40 + ((i * 29 + seed * 7) % 115);
    rect(g, x, y, 8 + (i % 3) * 5, 2 + (i % 2) * 2, mode === 'dark' ? 0x332344 : 0x9c4a7b, 0.22);
  }
}

function drawSunOrb(g, x, y, radius = 19, dim = false) {
  const glow = dim ? 0x9a654f : PALETTE.gold;
  // Raios quadrados, sem suavização, como sprites antigos.
  rect(g, x - 2, y - radius - 8, 4, 7, glow);
  rect(g, x - 2, y + radius + 1, 4, 7, glow);
  rect(g, x - radius - 8, y - 2, 7, 4, glow);
  rect(g, x + radius + 1, y - 2, 7, 4, glow);
  rect(g, x - radius - 4, y - radius - 4, 5, 5, glow);
  rect(g, x + radius, y - radius - 4, 5, 5, glow);
  rect(g, x - radius - 4, y + radius, 5, 5, glow);
  rect(g, x + radius, y + radius, 5, 5, glow);
  g.fillStyle(dim ? 0x9f6d53 : 0xffd36c, 1);
  g.fillCircle(x, y, radius);
  g.fillStyle(dim ? 0x68445c : 0xffefad, 0.55);
  g.fillCircle(x - 5, y - 5, Math.max(4, radius * 0.48));
}

function drawVenusPlanet(g, x, y, radius = 44, corrupted = false) {
  g.fillStyle(corrupted ? 0x3e264e : 0xe89ab0, 0.17);
  g.fillCircle(x, y, radius + 15);
  g.fillStyle(corrupted ? 0x4a355a : 0xeaa2b4, 1);
  g.fillCircle(x, y, radius);
  g.fillStyle(corrupted ? 0x76506f : 0xffd1b0, 0.82);
  g.fillCircle(x - 12, y - 11, radius * 0.55);
  // Faixas e manchas em blocos.
  rect(g, x - radius + 8, y - 2, radius * 1.35, 7, corrupted ? 0x30213f : 0xd27f9e, 0.75);
  rect(g, x - radius + 16, y + 14, radius, 5, corrupted ? 0x2a203e : 0xf5c2b0, 0.6);
  rect(g, x - 20, y - 27, 12, 5, corrupted ? 0x38233f : 0xffd6b7, 0.7);
  // Anel aproximado por segmentos diagonais.
  const ring = corrupted ? 0x8b5d9b : 0xffc4d0;
  line(g, x - radius - 24, y + 15, x + radius + 28, y - 12, ring, 4, 0.95);
  line(g, x - radius - 22, y + 20, x + radius + 30, y - 7, corrupted ? 0x4a315b : 0xffe0c2, 2, 1);
}

function drawHoodedSol(g, x, y, scale = 1, brightness = 1, faceVisible = false) {
  const px = (v) => Math.round(v * scale);
  // Sol deve parecer um pequeno mago acolhedor, não uma figura sombria.
  // A capa continua ampla e esconde sua identidade até a terceira fase,
  // mas usa tons de ameixa, violeta e dourado em vez de preto quase puro.
  const cloak = brightness < 0.45 ? 0x594766 : 0x5b4778;
  const cloakShadow = brightness < 0.45 ? 0x443550 : 0x49365f;
  const hood = brightness < 0.45 ? 0x685276 : 0x765b91;
  const edge = brightness < 0.45 ? 0xc99a62 : 0xf0c66f;
  const glow = brightness < 0.45 ? 0xb77a50 : 0xffd477;

  // Aura quente e suave: a luz do Sol aparece mesmo sob o capuz.
  g.fillStyle(glow, 0.18 * brightness);
  g.fillCircle(x + px(13), y + px(18), px(24));
  g.fillStyle(0xffe6a4, 0.08 * brightness);
  g.fillCircle(x + px(13), y + px(18), px(17));

  // Túnica de mago com mangas, painel central e barra dourada.
  rect(g, x + px(3), y + px(16), px(20), px(20), cloak);
  rect(g, x, y + px(18), px(5), px(14), cloakShadow);
  rect(g, x + px(21), y + px(18), px(5), px(14), cloakShadow);
  rect(g, x + px(6), y + px(31), px(14), px(5), cloakShadow);
  rect(g, x + px(4), y + px(34), px(18), px(3), edge, brightness);
  rect(g, x + px(11), y + px(17), px(4), px(16), hood, 0.72);
  rect(g, x + px(8), y + px(33), px(10), px(2), 0xffe4a0, brightness);

  // Capuz amplo e arredondado. A abertura é violeta iluminada, não um vazio preto.
  rect(g, x + px(5), y + px(7), px(16), px(15), hood);
  rect(g, x + px(7), y + px(9), px(12), px(10), cloakShadow);
  rect(g, x + px(9), y + px(10), px(9), px(7), faceVisible ? PALETTE.skin : 0x49364f);
  rect(g, x + px(4), y + px(8), px(4), px(10), cloak);
  rect(g, x + px(20), y + px(8), px(4), px(10), cloak);
  rect(g, x + px(7), y + px(5), px(12), px(4), hood);
  rect(g, x + px(9), y + px(3), px(8), px(3), hood);
  rect(g, x + px(7), y + px(17), px(14), px(2), edge, 0.9 * brightness);

  if (faceVisible) {
    // O rosto completo só será usado na revelação da terceira fase.
    rect(g, x + px(9), y + px(8), px(10), px(3), PALETTE.hair);
    rect(g, x + px(10), y + px(12), px(2), px(2), 0x241a2b);
    rect(g, x + px(16), y + px(12), px(2), px(2), 0x241a2b);
    rect(g, x + px(13), y + px(15), px(3), px(1), 0x9b5c4b);
  } else {
    // Dois pequenos reflexos sugerem olhos atentos sem revelar a identidade.
    rect(g, x + px(10), y + px(13), px(2), px(1), 0xffdfa0, 0.9 * brightness);
    rect(g, x + px(17), y + px(13), px(2), px(1), 0xffdfa0, 0.9 * brightness);
    rect(g, x + px(13), y + px(16), px(3), px(1), 0xc58c75, 0.55 * brightness);
  }

  // Broche solar maior e detalhes de costura para dar personalidade ao traje.
  rect(g, x + px(10), y + px(22), px(7), px(7), edge, brightness);
  rect(g, x + px(12), y + px(20), px(3), px(11), glow, brightness);
  rect(g, x + px(8), y + px(24), px(11), px(3), glow, brightness);
  rect(g, x + px(5), y + px(29), px(2), px(2), 0xffe3a0, brightness);
  rect(g, x + px(20), y + px(29), px(2), px(2), 0xffe3a0, brightness);

  // Pequena adaga prateada presa à lateral da túnica.
  rect(g, x + px(24), y + px(25), px(2), px(7), 0xd6e2ec, brightness);
  rect(g, x + px(23), y + px(30), px(4), px(2), edge, brightness);
  rect(g, x + px(23), y + px(23), px(3), px(2), 0xffe9b6, 0.9 * brightness);
}

function drawVenusHero(g, x, y, scale = 1, dressed = true) {
  const px = (v) => Math.round(v * scale);
  // Cabelo comprido e silhueta.
  rect(g, x + px(5), y + px(3), px(17), px(22), 0x191522);
  rect(g, x + px(2), y + px(11), px(5), px(19), 0x211725);
  rect(g, x + px(21), y + px(12), px(5), px(18), 0x211725);
  rect(g, x + px(8), y + px(7), px(12), px(11), 0xc98775);
  rect(g, x + px(8), y + px(7), px(12), px(3), 0x1b1724);
  rect(g, x + px(10), y + px(12), px(2), px(2), 0x281b28);
  rect(g, x + px(17), y + px(12), px(2), px(2), 0x281b28);
  if (dressed) {
    rect(g, x + px(5), y + px(20), px(18), px(16), 0x52765e);
    rect(g, x + px(2), y + px(27), px(24), px(8), 0x3a5b50);
    rect(g, x + px(9), y + px(20), px(10), px(4), 0x9c78a6);
  } else {
    rect(g, x + px(5), y + px(20), px(18), px(16), 0x4c5678);
    rect(g, x + px(2), y + px(27), px(24), px(8), 0x313c60);
    rect(g, x + px(9), y + px(20), px(10), px(4), 0xe0b65e);
    rect(g, x + px(23), y + px(17), px(2), px(11), 0xb5c5d7);
  }
  // Flor/acessório no cabelo.
  rect(g, x + px(5), y + px(8), px(3), px(3), 0xf2a6cf);
  rect(g, x + px(4), y + px(9), px(5), px(1), 0xffd7e8);
}

function drawBob(g, x, y, scale = 1, sweater = true, runPhase = 0) {
  const px = (v) => Math.round(v * scale);
  const stride = Math.round(Math.sin(runPhase * 11) * 1.5);
  const earFlop = Math.round(Math.sin(runPhase * 11 + 1) * 1.2);
  // Bob: salsichinha marrom, corpo comprido, pernas curtinhas e orelhas grandes.
  // O desenho mantém o suéter listrado da foto enviada pela Rafa.
  // Cauda e corpo comprido.
  rect(g, x + px(5), y + px(14), px(31), px(10), 0x70402b);
  rect(g, x + px(9), y + px(13), px(25), px(8), 0x965a39);
  rect(g, x + px(30), y + px(17), px(8), px(3), 0x553025);
  rect(g, x + px(4), y + px(22 + stride), px(5), px(6), 0x563024);
  rect(g, x + px(16), y + px(22 - stride), px(5), px(6), 0x563024);
  rect(g, x + px(29), y + px(22 + stride), px(5), px(6), 0x563024);
  // Cabeça e focinho compridinho.
  rect(g, x + px(4), y + px(7), px(15), px(13), 0x9b5d3c);
  rect(g, x + px(8), y + px(5), px(12), px(9), 0xb06b44);
  rect(g, x + px(14), y + px(12), px(13), px(6), 0x9a5839);
  rect(g, x + px(23), y + px(14), px(6), px(4), 0xc1845e);
  rect(g, x + px(27), y + px(14), px(4), px(3), 0x24171b);
  // Orelhas longas e expressivas.
  rect(g, x + px(4), y + px(0 + earFlop), px(5), px(12), 0x4b2924);
  rect(g, x + px(6), y + px(2 + earFlop), px(2), px(8), 0x8b4935);
  rect(g, x + px(16), y + px(1 - earFlop), px(6), px(12), 0x4b2924);
  rect(g, x + px(18), y + px(3 - earFlop), px(3), px(8), 0x9a5940);
  // Olhos escuros com brilho e sobrancelha suave.
  rect(g, x + px(11), y + px(10), px(2), px(2), 0x23161b);
  rect(g, x + px(12), y + px(10), px(1), px(1), 0xffe7c9);
  rect(g, x + px(19), y + px(11), px(2), px(2), 0x23161b);
  rect(g, x + px(20), y + px(11), px(1), px(1), 0xffe7c9);
  // Suéter arco-íris: gola amarela e faixas azul, rosa e lilás.
  if (sweater) {
    rect(g, x + px(9), y + px(14), px(19), px(10), 0xe2bd55);
    rect(g, x + px(9), y + px(16), px(19), px(2), 0x5aa6d4);
    rect(g, x + px(9), y + px(18), px(19), px(2), 0xd86a9d);
    rect(g, x + px(9), y + px(20), px(19), px(2), 0x8d6bb3);
    rect(g, x + px(10), y + px(14), px(17), px(2), 0xf1d66d);
  }
  // Coleira vermelha discreta, visível como detalhe de identidade.
  rect(g, x + px(8), y + px(13), px(7), px(2), 0xb7464a, 0.95);
  rect(g, x + px(13), y + px(14), px(2), px(2), 0xf1cf88, 0.95);
}

function drawGround(g, dark = false) {
  const base = dark ? 0x211a39 : 0x39284c;
  rect(g, 0, 190, GAME_WIDTH, 80, base);
  rect(g, 0, 190, GAME_WIDTH, 5, dark ? 0x44304f : 0x6c4566);
  for (let i = 0; i < 45; i++) {
    const x = (i * 37) % GAME_WIDTH;
    const y = 197 + ((i * 19) % 62);
    rect(g, x, y, 2 + (i % 2), 2, dark ? 0x584265 : 0x94705f, 0.8);
  }
}

class MenuScene extends Phaser.Scene {
  constructor() { super('MenuScene'); }

  preload() { preloadBackground(this, 'bg-menu'); preloadHeroAtlases(this); }

  create() {
    placeBackground(this, 'bg-menu');
    this.background = this.add.graphics();
    this.drawMenu();
    // Sprites finais em pixel art, baseados nas referências de Sol e Vênus.
    if (this.textures.exists('sol-sprites')) {
      this.add.ellipse(135, 182, 24, 6, 0x11101a, 0.34).setDepth(1.7);
      this.add.ellipse(205, 182, 24, 6, 0x11101a, 0.34).setDepth(1.7);
      this.add.sprite(135, 181, 'sol-sprites', 0).setOrigin(0.5, 1).setScale(0.31).setDepth(2);
      this.add.sprite(205, 181, 'venus-sprites', 0).setOrigin(0.5, 1).setScale(0.31).setDepth(2);
    }
    if (this.textures.exists('bob-sprites')) {
      this.add.ellipse(190, 217, 31, 7, 0x11101a, 0.34).setDepth(3.7);
      this.add.sprite(190, 216, 'bob-sprites', 3).setOrigin(0.5, 1).setScale(0.30).setDepth(4);
    } else {
      const bobMenu = this.add.graphics().setDepth(3);
      drawBob(bobMenu, 170, 185, 1.12, true);
    }

    this.add.text(235, 29, 'SOL & VÊNUS', {
      fontFamily: 'Georgia, serif', fontSize: '28px', color: '#fff0c2',
      stroke: '#493047', strokeThickness: 4
    }).setOrigin(0.5);
    this.add.text(235, 55, 'O FRAGMENTO DE LUZ', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '11px', color: '#ffe4b4',
      letterSpacing: 2, stroke: '#493047', strokeThickness: 2
    }).setOrigin(0.5);

    panel(this, 337, 83, 132, 153, 0.94);
    this.add.text(403, 96, 'JORNADA', { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#ffe1a0' })
      .setOrigin(0.5).setDepth(3);
    this.makeButton(403, 121, 'INICIAR', () => navigateToScene('IntroScene', undefined, this), 112);
    this.makeButton(403, 154, 'CAPÍTULOS', () => navigateToScene('ChapterSelectScene', undefined, this), 112);
    this.makeButton(403, 187, 'CONTROLES', () => this.showInfo('CONTROLES', 'WASD / SETAS: mover.\nJ ou ESPAÇO: atacar com a adaga.\nE: conversar e interagir.\nFase 3: escolha com 1 ou 2.\nNo celular: toque nas opções e use os botões.'), 112);
    this.makeButton(403, 220, 'CRÉDITOS', () => this.showInfo('CRÉDITOS', 'Uma história de Sol, Vênus e Bob.\nConceito e roteiro: Alysson.\nDesenvolvimento em etapas.\nFeito com carinho.'), 112);

    this.add.text(242, 245, 'Uma jornada sobre presença, confiança e cuidado.', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#fff0d9',
      backgroundColor: '#46313a', padding: { x: 7, y: 4 }, stroke: '#302033', strokeThickness: 2
    }).setOrigin(0.5);
    this.add.text(240, 263, 'EDIÇÃO MULTIPLATAFORMA', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#f4d7bd', stroke: '#302033', strokeThickness: 1
    }).setOrigin(0.5);
  }

  drawMenu() {
    const g = this.background;
    g.clear();
    // Os protagonistas são adicionados como sprites no create(); aqui ficam só os brilhos decorativos.
    // Pontos de luz discretos ao redor do trio.
    rect(g, 125, 154, 2, 2, PALETTE.paleGold);
    rect(g, 245, 153, 2, 2, PALETTE.pink);
    rect(g, 254, 208, 3, 3, PALETTE.paleGold);
  }

  makeButton(x, y, label, action, width = 100) {
    const bg = this.add.graphics();
    const draw = (hover = false) => {
      bg.clear();
      rect(bg, x - width / 2 - 1, y - 12, width + 2, 24, 0x211923, 0.98);
      rect(bg, x - width / 2, y - 11, width, 22, hover ? 0x895d48 : 0x523b3b, 0.99);
      line(bg, x - width / 2, y - 11, x + width / 2, y - 11, 0xffe2a5, 2);
      line(bg, x - width / 2, y + 11, x + width / 2, y + 11, 0x9f7458, 2);
      line(bg, x - width / 2, y - 11, x - width / 2, y + 11, 0xd7ae78, 1, 0.9);
      line(bg, x + width / 2, y - 11, x + width / 2, y + 11, 0xd7ae78, 1, 0.9);
    };
    draw(false);
    const text = this.add.text(x, y, label, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe8b3'
    }).setOrigin(0.5);
    const hit = this.add.rectangle(x, y, width + 4, 28, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => draw(true));
    hit.on('pointerout', () => draw(false));
    hit.on('pointerdown', action);
    return { hit, text };
  }

  showInfo(title, message) {
    // Evita abrir duas janelas sobrepostas.
    if (this.infoModal && this.infoModal.active) return;

    const shade = this.add.rectangle(240, 135, 480, 270, 0x05040d, 0.78).setInteractive();
    const frame = panel(this, 82, 76, 316, 116, 1);
    const heading = this.add.text(240, 91, title, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '14px', color: '#ffdf9a'
    }).setOrigin(0.5);
    const body = this.add.text(240, 130, message, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#f7e9d1',
      align: 'center', lineSpacing: 7, wordWrap: { width: 286 }
    }).setOrigin(0.5);
    const close = this.add.text(240, 177, 'FECHAR', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#ffcb65',
      backgroundColor: '#50383a', padding: { x: 10, y: 4 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    // Todos os elementos fazem parte do mesmo grupo. Assim, nenhum texto ou
    // moldura fica esquecido na tela quando o jogador fecha a janela.
    this.infoModal = this.add.container(0, 0, [shade, frame, heading, body, close]).setDepth(20);
    const cleanup = () => {
      if (!this.infoModal || !this.infoModal.active) return;
      this.infoModal.destroy(true);
      this.infoModal = null;
      this.closeInfoModal = null;
    };
    this.closeInfoModal = cleanup;
    close.on('pointerdown', (pointer, localX, localY, event) => {
      event?.stopPropagation?.();
      cleanup();
    });
    shade.on('pointerdown', cleanup);
  }
}


/*
 * SELEÇÃO DE CAPÍTULOS
 * Permite testar diretamente os trechos que já estão implementados,
 * sem repetir o prólogo ou as fases anteriores a cada atualização.
 */
class ChapterSelectScene extends Phaser.Scene {
  constructor() { super('ChapterSelectScene'); }
  preload() { preloadBackground(this, 'bg-space'); }

  create() {
    this._transitioning = false;
    this.input.enabled = false;
    placeBackground(this, 'bg-space', 0xd7cce8, 0.96);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x151326, 0.34).setOrigin(0).setDepth(-25);

    this.chapters = [
      { title: 'PRÓLOGO', subtitle: 'A origem da jornada', scene: 'IntroScene', unlocked: true },
      { title: '01 · CONHECER', subtitle: 'Reino de Gelo', scene: 'FirstStageScene', unlocked: true },
      { title: '02 · APENAS EU', subtitle: 'Floresta dos Sussurros', scene: 'SecondStageScene', unlocked: true },
      { title: '03 · SE ENCONTRANDO', subtitle: 'O deserto sem areia', scene: 'ThirdStageScene', unlocked: true },
      { title: '04 · CONFIAR?', subtitle: 'Espaço profundo', scene: 'FourthStageScene', unlocked: true },
      { title: '05 · O NÚCLEO', subtitle: 'O coração de Vênus', scene: 'FifthStageScene', unlocked: true }
    ];

    showChapterOverlay(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => hideGameOverlay(this));
  }

  launchChapter(chapter) {
    if (this._transitioning || !chapter || !chapter.unlocked) return;
    this._transitioning = true;
    if (!navigateToScene(chapter.scene, undefined, this)) this._transitioning = false;
  }

  returnToMenu() {
    // Voltar ao menu reinicia a aplicação a partir do ponto de entrada.
    // Isso limpa qualquer cena Phaser suspensa e evita canvas preto após várias trocas.
    returnToMainMenu(this);
  }
}

const SHOTS = [
  {
    speaker: 'NARRADOR',
    text: 'Por incontáveis ciclos, o Sol observou Vênus. Mesmo distante, encontrava alegria em vê-la brilhar.',
    art: 'watch'
  },
  {
    speaker: 'NARRADOR',
    text: 'A luz de Vênus parecia alcançar lugares que nem mesmo o Sol conseguia iluminar.',
    art: 'glow'
  },
  {
    speaker: 'NARRADOR',
    text: 'Até que, pouco a pouco, aquele brilho começou a oscilar. Primeiro quase imperceptível. Depois, cada vez mais fraco.',
    art: 'flicker'
  },
  {
    speaker: 'NARRADOR',
    text: 'Cometas atravessaram o céu. Seus fragmentos caíram sobre Vênus, espalhando uma energia desconhecida.',
    art: 'meteors'
  },
  {
    speaker: 'SOL',
    text: 'Eu preciso chegar até ela... Mas, se abandonar minha órbita, posso desestabilizar os outros planetas.',
    art: 'orbit'
  },
  {
    speaker: 'NARRADOR',
    text: 'Sem poder partir, o Sol reuniu o que podia oferecer: uma pequena parte de sua própria luz.',
    art: 'fragment'
  },
  {
    speaker: 'NARRADOR',
    text: 'O fragmento atravessou a escuridão, levando consigo uma promessa silenciosa: encontrar Vênus e caminhar ao seu lado.',
    art: 'journey'
  },
  {
    speaker: 'NARRADOR',
    text: 'Ao chegar, encontrou um mundo ferido. Cinco fragmentos da essência de Vênus estavam perdidos por regiões distantes.',
    art: 'fragments'
  },
  {
    speaker: 'NARRADOR',
    text: 'A primeira trilha começava em um reino coberto de neve. E, sem saber o que encontraria, o pequeno Sol deu seu primeiro passo.',
    art: 'snow'
  }
];

class IntroScene extends Phaser.Scene {
  constructor() { super('IntroScene'); }

  create() {
    this.shotIndex = 0;
    this.world = this.add.container(0, 0);
    this.ui = this.add.container(0, 0);

    this.dialoguePanel = this.add.graphics();
    this.ui.add(this.dialoguePanel);
    this.speakerText = this.add.text(18, 201, '', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#ffcf78'
    });
    this.dialogueText = this.add.text(18, 216, '', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#fff0d7',
      wordWrap: { width: 398 }, lineSpacing: 3
    });
    this.ui.add([this.speakerText, this.dialogueText]);

    this.nextButtonBg = this.add.graphics();
    this.nextButtonText = this.add.text(430, 251, 'CONTINUAR ▶', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe6a8'
    }).setOrigin(1, 0.5);
    this.nextButton = this.add.rectangle(425, 251, 94, 27, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    this.ui.add([this.nextButtonBg, this.nextButtonText, this.nextButton]);
    this.nextButton.on('pointerdown', () => this.advance());

    this.input.keyboard.on('keydown-SPACE', () => this.advance());
    this.input.keyboard.on('keydown-ENTER', () => this.advance());
    this.showShot();
    addSceneMenuButton(this);
  }

  advance() {
    if (this.shotIndex < SHOTS.length - 1) {
      this.shotIndex += 1;
      this.showShot();
    } else {
      navigateToScene('FirstStageScene', undefined, this);
    }
  }

  showShot() {
    this.world.removeAll(true);
    const shot = SHOTS[this.shotIndex];
    const g = this.add.graphics();
    this.world.add(g);
    this.drawArtwork(g, shot.art);

    this.dialoguePanel.clear();
    rect(this.dialoguePanel, 8, 195, 464, 67, 0x100c22, 0.96);
    line(this.dialoguePanel, 8, 195, 472, 195, PALETTE.gold, 1, 0.95);
    line(this.dialoguePanel, 8, 262, 472, 262, PALETTE.gold, 1, 0.7);

    this.speakerText.setText(shot.speaker);
    this.dialogueText.setText(shot.text);
    this.nextButtonText.setText(this.shotIndex === SHOTS.length - 1 ? 'ENTRAR ▶' : 'CONTINUAR ▶');

    const progressText = `${String(this.shotIndex + 1).padStart(2, '0')} / ${SHOTS.length}`;
    const progress = this.add.text(240, 184, progressText, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#c3a7c9'
    }).setOrigin(0.5);
    this.world.add(progress);
  }

  drawArtwork(g, type) {
    const isDark = ['flicker', 'meteors', 'orbit', 'journey', 'fragments'].includes(type);
    drawSky(g, isDark ? 'dark' : 'cosmic', 29 + this.shotIndex);

    if (type === 'watch' || type === 'glow') {
      drawSunOrb(g, 88, 92, 25, false);
      drawVenusPlanet(g, 351, 105, 48, false);
      drawGround(g, false);
      drawHoodedSol(g, 155, 137, 1.05, 1, false);
      drawVenusHero(g, 314, 137, 1.05, true);
      if (type === 'glow') {
        g.fillStyle(0xffcf83, 0.12);
        g.fillCircle(351, 105, 75);
        rect(g, 340, 48, 3, 3, PALETTE.paleGold);
        rect(g, 375, 77, 2, 2, PALETTE.paleGold);
      }
      return;
    }

    if (type === 'flicker') {
      drawSunOrb(g, 88, 92, 24, false);
      drawVenusPlanet(g, 351, 105, 48, true);
      g.fillStyle(0x080816, 0.37);
      g.fillCircle(351, 105, 67);
      drawGround(g, true);
      drawHoodedSol(g, 155, 137, 1.05, 1, false);
      drawVenusHero(g, 314, 137, 1.05, true);
      return;
    }

    if (type === 'meteors') {
      drawVenusPlanet(g, 355, 113, 49, true);
      drawSunOrb(g, 75, 77, 21, false);
      const meteors = [[196, 25, 246, 69], [262, 12, 307, 61], [385, 28, 407, 69], [311, 58, 337, 91], [145, 54, 185, 89]];
      meteors.forEach(([x1, y1, x2, y2], i) => {
        line(g, x1, y1, x2, y2, 0xffb56f, i === 1 ? 3 : 2, 0.95);
        rect(g, x2 - 2, y2 - 2, 5, 5, i % 2 ? 0xffe0a0 : 0xf08eaa);
      });
      g.fillStyle(0x110e20, 0.45);
      g.fillCircle(355, 113, 60);
      return;
    }

    if (type === 'orbit') {
      drawSunOrb(g, 240, 91, 31, false);
      // Trilhas orbitais e pequenos planetas.
      line(g, 43, 93, 438, 93, 0x9473ad, 1, 0.6);
      line(g, 240, 26, 240, 163, 0x9473ad, 1, 0.45);
      g.lineStyle(1, 0x9a78b6, 0.7);
      g.strokeEllipse(240, 93, 370, 125);
      drawVenusPlanet(g, 377, 92, 20, true);
      g.fillStyle(0x8c9cb8, 1); g.fillCircle(122, 123, 10);
      g.fillStyle(0xa18a73, 1); g.fillCircle(240, 157, 8);
      drawHoodedSol(g, 216, 121, 0.85, 1, false);
      rect(g, 369, 61, 3, 3, PALETTE.gold);
      return;
    }

    if (type === 'fragment') {
      drawSunOrb(g, 110, 90, 29, false);
      drawVenusPlanet(g, 383, 102, 37, true);
      // Fragment separado do Sol.
      line(g, 137, 91, 295, 91, 0xffd57a, 1, 0.45);
      g.fillStyle(0xffe49a, 0.22); g.fillCircle(222, 91, 20);
      rect(g, 217, 83, 10, 16, 0xffd26d);
      rect(g, 214, 88, 16, 6, 0xfff0b4);
      return;
    }

    if (type === 'journey') {
      drawVenusPlanet(g, 410, 104, 41, true);
      g.fillStyle(0xffd27a, 0.2); g.fillCircle(222, 95, 29);
      rect(g, 217, 89, 10, 13, 0xffdf8c);
      rect(g, 213, 93, 18, 5, 0xfff0b4);
      line(g, 52, 140, 220, 95, 0xffd27a, 1, 0.48);
      line(g, 220, 95, 372, 104, 0xffd27a, 1, 0.25);
      for (let i = 0; i < 12; i++) rect(g, 72 + i * 24, 132 - i * 3, 2, 2, 0xffe9b2, 0.8);
      return;
    }

    if (type === 'fragments') {
      drawVenusPlanet(g, 242, 108, 57, true);
      g.fillStyle(0x120e24, 0.42); g.fillCircle(242, 108, 63);
      const shards = [[167, 62], [303, 56], [324, 132], [181, 142], [243, 31]];
      shards.forEach(([x, y], i) => {
        rect(g, x, y, 8, 13, i % 2 ? 0x9b6eae : 0x6e5b9a);
        rect(g, x + 2, y - 3, 4, 4, i % 2 ? 0xcea0da : 0xb58ad0);
      });
      return;
    }

    if (type === 'snow') {
      // Primeira região: o reino de gelo.
      rect(g, 0, 130, GAME_WIDTH, 65, 0x263653);
      rect(g, 0, 164, GAME_WIDTH, 31, 0x9eb4c4);
      rect(g, 0, 193, GAME_WIDTH, 2, 0xe7e9e4);
      // Pinheiros em camadas de pixels.
      for (let i = 0; i < 6; i++) {
        const x = 24 + i * 78;
        rect(g, x + 10, 96 + (i % 2) * 10, 5, 54, 0x513e4d);
        rect(g, x, 108 + (i % 2) * 10, 25, 8, 0x31566a);
        rect(g, x + 4, 96 + (i % 2) * 10, 17, 9, 0x47788a);
        rect(g, x + 7, 86 + (i % 2) * 10, 11, 9, 0x78a5b3);
        rect(g, x + 5, 88 + (i % 2) * 10, 4, 3, 0xf4f0e5);
      }
      for (let i = 0; i < 28; i++) rect(g, (i * 47) % GAME_WIDTH, 35 + (i * 31) % 140, 2, 2, 0xf2f1eb, 0.9);
      drawHoodedSol(g, 224, 143, 1.12, 0.9, false);
      rect(g, 256, 179, 3, 3, 0x9fe3e8);
      return;
    }
  }
}

class FirstStageScene extends Phaser.Scene {
  constructor() { super('FirstStageScene'); }

  preload() {
    preloadBackground(this, 'bg-snow');
    preloadBackground(this, 'bg-observatory');
    preloadBackground(this, 'bg-trust');
  }

  create() {
    this._svRestartPending = false;
    this._defeatShown = false;
    this.mode = 'trail'; // trail -> memory
    this.player = {
      x: 58, y: 174, speed: 82, facing: 1, backFacing: false, hp: 3,
      invulnerable: 0, attackTimer: 0, brightness: 0.92,
      walkTime: 0, moving: false
    };
    this.touch = { left: false, right: false, up: false, down: false };
    this.enemies = [
      { x: 165, y: 175, origin: 165, range: 22, speed: 17, hp: 2, alive: true, phase: 0.2, marked: true, hitFlash: 0, stagger: 0 },
      { x: 275, y: 164, origin: 275, range: 18, speed: 21, hp: 2, alive: true, phase: 2.1, marked: false, hitFlash: 0, stagger: 0 },
      { x: 365, y: 178, origin: 365, range: 25, speed: 18, hp: 2, alive: true, phase: 4.0, marked: true, hitFlash: 0, stagger: 0 }
    ];
    this.lastDamage = 0;
    this.dialogueOpen = false;
    this.stageFinished = false;
    this.clueSeen = false;
    this.venusX = 414;
    this.venusY = 143;
    this.venusTargetX = 414;
    this.venusDefenseCooldown = 0;
    this.venusAttackTimer = 0;
    this.memoryShards = [];
    this.snowflakes = Array.from({ length: 32 }, (_, i) => ({
      x: (i * 71) % GAME_WIDTH,
      y: (i * 43) % 195,
      speed: 9 + (i % 5) * 3,
      drift: (i % 3) - 1
    }));

    placeBackground(this, 'bg-snow');
    this.backgroundGraphics = this.add.graphics();
    this.drawBackground();
    this.entities = this.add.graphics();
    this.effects = this.add.graphics();
    createHeroSpriteObjects(this);
    this.drawHUD();
    this.drawEntities();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,J,SPACE,E');
    this.input.keyboard.on('keydown-J', () => this.attack());
    this.input.keyboard.on('keydown-SPACE', () => this.attack());
    this.input.keyboard.on('keydown-E', () => this.interact());

    this.createTouchControls();
    addSceneMenuButton(this);
    this.showToast('Afaste as criaturas. Vênus continuará por conta própria.');
  }

  drawBackground() {
    const g = this.backgroundGraphics;
    g.clear();
    placeBackground(this, 'bg-snow');
    return;
    drawSky(g, 'dark', 83);
    // Montanhas distantes e vale nevado.
    rect(g, 0, 112, 480, 85, 0x1c2b45);
    [[0, 147, 52, 40], [45, 130, 65, 58], [115, 145, 72, 44], [190, 126, 76, 61], [277, 145, 74, 45], [354, 126, 66, 63], [420, 143, 60, 46]].forEach(([x,y,w,h], i) => {
      rect(g, x, y, w, h, i % 2 ? 0x263d57 : 0x304a62);
      rect(g, x + 9, y + 4, Math.max(10, w - 20), 5, 0x91adbd, 0.55);
    });
    for (let i = 0; i < 9; i++) {
      const x = i * 59 - 13;
      const baseY = 175 - (i % 3) * 10;
      rect(g, x + 13, baseY - 43, 5, 47, 0x493a48);
      rect(g, x + 2, baseY - 37, 27, 8, 0x25495a);
      rect(g, x + 6, baseY - 47, 19, 10, 0x376a79);
      rect(g, x + 9, baseY - 55, 13, 9, 0x5a8d99);
      rect(g, x + 11, baseY - 60, 9, 7, 0x8ab6b8);
      rect(g, x + 5, baseY - 35, 5, 3, 0xe4eff0, 0.8);
    }
    rect(g, 0, 184, 480, 86, 0x9db9c8);
    rect(g, 0, 184, 480, 5, 0xeaf1ed);
    rect(g, 0, 198, 480, 72, 0x7897ad, 0.35);
    for (let i = 0; i < 90; i++) {
      const x = (i * 53) % 480;
      const y = 190 + ((i * 29) % 76);
      rect(g, x, y, i % 4 === 0 ? 3 : 2, 2, i % 2 ? 0xe5eff0 : 0x63889f, 0.6);
    }
    [[92,178],[240,184],[402,181]].forEach(([x,y], i) => {
      rect(g, x, y - 10, 3, 10, i === 1 ? 0x9de3e4 : 0x83b9d0, 0.9);
      rect(g, x - 3, y - 5, 9, 3, 0xb5e7e7, 0.75);
    });
    // Pegadas pequenas seguem a trilha; ainda não revelam quem passou por ali.
    this.drawPawPrints(g, [[306,187],[319,190],[332,193],[345,196]]);
    g.fillStyle(0xffd98a, 0.12); g.fillCircle(438, 143, 25);
    rect(g, 434, 130, 7, 16, 0xffd783, 0.75);
    rect(g, 431, 135, 13, 5, 0xffefb2, 0.8);
  }

  drawMemoryBackground() {
    const g = this.backgroundGraphics;
    g.clear();
    placeBackground(this, 'bg-observatory');
    return;
    drawSky(g, 'cosmic', 119);
    // Observatório congelado: a primeira lembrança fica guardada aqui.
    rect(g, 0, 118, 480, 77, 0x26334d);
    [[0,145,72,50],[76,128,64,66],[340,132,58,62],[405,145,75,49]].forEach(([x,y,w,h], i) => {
      rect(g, x, y, w, h, i % 2 ? 0x344e68 : 0x2a405b);
      rect(g, x + 8, y + 5, w - 16, 5, 0xa7c6d0, 0.48);
    });
    // Arcos de pedra e cristais ao redor do altar.
    rect(g, 176, 112, 8, 77, 0x536b83);
    rect(g, 296, 112, 8, 77, 0x536b83);
    rect(g, 184, 112, 112, 6, 0x718da0);
    rect(g, 190, 118, 100, 3, 0xb4c9d2, 0.7);
    rect(g, 0, 184, 480, 86, 0x8eaabb);
    rect(g, 0, 184, 480, 5, 0xe9f0e9);
    for (let i = 0; i < 75; i++) {
      const x = (i * 61) % 480;
      const y = 192 + ((i * 23) % 70);
      rect(g, x, y, 2, 2, i % 2 ? 0xdcebf0 : 0x68879e, 0.65);
    }
    // Aurora em faixas suaves de pixels.
    rect(g, 35, 57, 118, 3, 0x8c82bc, 0.25);
    rect(g, 60, 63, 145, 2, 0xc18ac0, 0.22);
    rect(g, 278, 51, 142, 3, 0x91b3c6, 0.22);
    // Altar ainda apagado: acende quando os três ecos forem reunidos.
    rect(g, 392, 162, 32, 17, 0x596f8a);
    rect(g, 397, 157, 22, 7, 0x7f9eb1);
    rect(g, 405, 148, 6, 12, 0x8da9bb, 0.8);
    this.drawPawPrints(g, [[74,211],[84,215],[95,219]]);
  }

  drawTrustBackground() {
    const g = this.backgroundGraphics;
    g.clear();
    placeBackground(this, 'bg-trust', 0xd8d5e5, 0.98);
    return;
    drawSky(g, 'dark', 151);
    // Passagem dos Sussurros: ruínas geladas onde os medos ganham forma.
    rect(g, 0, 113, 480, 82, 0x20243e);
    [[0,143,72,52],[74,126,54,69],[354,128,58,67],[411,145,69,50]].forEach(([x,y,w,h], i) => {
      rect(g, x, y, w, h, i % 2 ? 0x38405d : 0x2d344f);
      rect(g, x + 7, y + 5, Math.max(12, w - 14), 4, 0x8b9cb0, 0.42);
      rect(g, x + 12, y + 17, 3, 13, 0x66758e, 0.45);
    });
    // Arcos interrompidos e cristais escuros emolduram o encontro.
    rect(g, 121, 105, 5, 78, 0x4d526f);
    rect(g, 121, 105, 48, 5, 0x68718d);
    rect(g, 164, 105, 5, 18, 0x4d526f);
    rect(g, 300, 112, 5, 70, 0x4d526f);
    rect(g, 300, 112, 42, 5, 0x68718d);
    for (let i = 0; i < 11; i++) {
      const x = 18 + i * 43;
      const y = 166 - (i % 3) * 12;
      rect(g, x, y, 4, 19, i % 2 ? 0x647a94 : 0x536985, 0.86);
      rect(g, x - 3, y - 4, 10, 5, 0x9aafbd, 0.55);
    }
    rect(g, 0, 184, 480, 86, 0x879daf);
    rect(g, 0, 184, 480, 5, 0xe7edf0);
    for (let i = 0; i < 78; i++) {
      const x = (i * 59) % 480;
      const y = 193 + ((i * 31) % 72);
      rect(g, x, y, i % 5 === 0 ? 3 : 2, 2, i % 2 ? 0xd8e8ec : 0x5d7c96, 0.58);
    }
    // Fios de névoa dão a sensação de vozes atravessando a passagem.
    for (let i = 0; i < 8; i++) {
      const x = (i * 67 + 23) % 430;
      const y = 66 + (i % 4) * 17;
      rect(g, x, y, 26, 2, i % 2 ? 0x8b719d : 0x7186a8, 0.2);
      rect(g, x + 9, y + 4, 17, 2, 0xb58caf, 0.14);
    }
    this.drawPawPrints(g, [[48,215],[60,218],[72,221]]);
  }

  drawPawPrints(g, points) {
    points.forEach(([x, y], i) => {
      const alpha = 0.68 - i * 0.08;
      rect(g, x, y, 3, 3, 0x665b65, alpha);
      rect(g, x + 4, y - 3, 2, 2, 0x665b65, alpha * 0.85);
      rect(g, x - 3, y - 3, 2, 2, 0x665b65, alpha * 0.85);
      rect(g, x + 1, y - 5, 2, 2, 0x665b65, alpha * 0.75);
    });
  }

  drawHUD() {
    panel(this, 8, 8, 127, 31, 0.9).setDepth(5);
    this.add.text(16, 13, 'SOL · FRAGMENTO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe2a0' }).setDepth(6);
    this.hpText = this.add.text(16, 25, 'LUZ  ♥ ♥ ♥', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    panel(this, 344, 8, 128, 31, 0.9).setDepth(5);
    this.objectiveText = this.add.text(352, 13, 'OBJETIVO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe2a0' }).setDepth(6);
    this.progressText = this.add.text(352, 25, 'Criaturas: 0 / 3', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    this.hintText = this.add.text(240, 205, 'WASD / SETAS: mover   J: adaga   E: interagir', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#33475f', backgroundColor: '#d9e7e7', padding: { x: 5, y: 3 }
    }).setOrigin(0.5).setDepth(6);
  }

  createTouchControls() {
    if (!isTouchDevice()) return;
    this.touchControls = [];
    const addButton = (label, x, y, key, repeat = true) => {
      const bg = this.add.graphics().setDepth(10);
      const draw = (down) => {
        bg.clear();
        bg.fillStyle(down ? 0x8c679e : 0x211b38, down ? 0.9 : 0.72);
        bg.fillRoundedRect(x - 14, y - 12, 28, 24, 4);
        bg.lineStyle(1, 0xffd783, 0.85); bg.strokeRoundedRect(x - 14, y - 12, 28, 24, 4);
      };
      draw(false);
      const text = this.add.text(x, y, label, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '11px', color: '#fff0d0' }).setOrigin(0.5).setDepth(11);
      const hit = this.add.rectangle(x, y, 34, 30, 0xffffff, 0.001).setDepth(12).setInteractive();
      hit.on('pointerdown', () => {
        draw(true);
        if (repeat) this.touch[key] = true;
        else if (key === 'attack') this.attack();
        else if (key === 'interact') this.interact();
      });
      const release = () => { draw(false); if (repeat) this.touch[key] = false; };
      hit.on('pointerup', release);
      hit.on('pointerupoutside', release);
      this.touchControls.push({ hit, bg, text, release, key, repeat });
    };
    addButton('◀', 34, 243, 'left');
    addButton('▶', 70, 243, 'right');
    addButton('▲', 52, 216, 'up');
    addButton('▼', 52, 245, 'down');
    addButton('ATQ', 424, 238, 'attack', false);
    addButton('AÇÃO', 375, 238, 'interact', false);
  }

  update(time, delta) {
    if (this.stageFinished || this.dialogueOpen) return;
    const dt = Math.min(delta / 1000, 0.04);
    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touch.right;
    const up = this.cursors.up.isDown || this.keys.W.isDown || this.touch.up;
    const down = this.cursors.down.isDown || this.keys.S.isDown || this.touch.down;
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    const length = Math.hypot(dx, dy) || 1;
    dx /= length; dy /= length;
    this.player.moving = dx !== 0 || dy !== 0;
    if (Math.abs(dy) > Math.abs(dx)) this.player.backFacing = dy < 0;
    else if (dx !== 0) this.player.backFacing = false;
    if (dx !== 0) this.player.facing = Math.sign(dx);
    if (this.player.moving) this.player.walkTime += dt * 11;
    this.player.x = Phaser.Math.Clamp(this.player.x + dx * this.player.speed * dt, 20, 452);
    this.player.y = Phaser.Math.Clamp(this.player.y + dy * this.player.speed * dt, 145, 188);
    this.player.invulnerable = Math.max(0, this.player.invulnerable - dt);
    this.player.attackTimer = Math.max(0, this.player.attackTimer - dt);
    this.venusDefenseCooldown = Math.max(0, this.venusDefenseCooldown - dt);
    this.venusAttackTimer = Math.max(0, this.venusAttackTimer - dt);
    if (this.lastDamage > 0) this.lastDamage = Math.max(0, this.lastDamage - dt);

    if (this.mode === 'trail') this.updateTrail(dt);
    else if (this.mode === 'memory') this.updateMemory(dt);
    else if (this.mode === 'trust') this.updateTrust(dt);

    this.snowflakes.forEach((flake) => {
      flake.y += flake.speed * dt;
      flake.x += flake.drift * dt * 2;
      if (flake.y > 195) { flake.y = 20; flake.x = (flake.x + 97) % GAME_WIDTH; }
    });
    this.drawEntities();
  }

  updateTrail(dt) {
    const defeated = this.enemies.filter((enemy) => !enemy.alive).length;
    this.venusTargetX = 414 - defeated * 19;
    this.venusX = Phaser.Math.Linear(this.venusX, this.venusTargetX, Math.min(1, dt * 1.8));

    this.enemies.forEach((enemy) => {
      if (!enemy.alive) return;
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      enemy.stagger = Math.max(0, enemy.stagger - dt);
      const distance = Math.abs(this.player.x - enemy.x);
      if (enemy.stagger <= 0) {
        if (distance < 85) enemy.x += Math.sign(this.player.x - enemy.x) * enemy.speed * dt * 0.55;
        else {
          enemy.phase += dt * 1.1;
          enemy.x = enemy.origin + Math.sin(enemy.phase) * enemy.range;
        }
      }
      enemy.x = Phaser.Math.Clamp(enemy.x, 24, 452);
      if (Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y) < 17 && this.player.invulnerable <= 0 && this.lastDamage <= 0) {
        this.player.hp -= 1;
        this.player.invulnerable = 0.95;
        this.lastDamage = 0.5;
        this.player.brightness = Math.max(0.7, this.player.brightness - 0.035);
        this.player.x = Phaser.Math.Clamp(this.player.x - this.player.facing * 18, 20, 452);
        this.hpText.setText(`LUZ  ${'♥ '.repeat(Math.max(0, this.player.hp))}`);
        if (this.player.hp <= 0) this.showDefeat();
      }
    });

    // Vênus sabe se defender: quando uma criatura se aproxima demais, ela a repele com o cajado.
    if (this.venusDefenseCooldown <= 0) {
      const venusCenter = this.venusX + 14;
      const threat = this.enemies.find((enemy) => enemy.alive && Math.abs(enemy.x - venusCenter) < 37);
      if (threat) {
        threat.stagger = 0.72;
        threat.x += Math.sign(threat.x - venusCenter || 1) * 12;
        threat.hitFlash = 0.22;
        this.venusDefenseCooldown = 2.1;
        this.venusAttackTimer = 0.28;
        this.showToast('Vênus se defendeu com o próprio cajado.');
      }
    }
  }

  updateMemory(dt) {
    // Vênus continua explorando por escolha própria; o Sol não a conduz.
    this.venusX = Phaser.Math.Linear(this.venusX, this.venusTargetX, Math.min(1, dt * 0.9));
    this.memoryShards.forEach((shard) => {
      if (shard.collected) return;
      if (Math.hypot(this.player.x - shard.x, this.player.y - shard.y) < 17) {
        shard.collected = true;
        const count = this.memoryShards.filter((item) => item.collected).length;
        this.progressText.setText(`Ecos: ${count} / 3`);
        this.showToast(count < 3 ? 'Um eco da lembrança voltou a brilhar.' : 'Os três ecos se reuniram. Aproxime-se do cristal.');
      }
    });
  }

  updateTrust(dt) {
    const boss = this.trustBoss;
    if (!boss || boss.resolved) return;

    boss.openTimer = Math.max(0, boss.openTimer - dt);
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    boss.pulseTimer = Math.max(0, boss.pulseTimer - dt);
    boss.attackCooldown -= dt;
    this.venusAssistCooldown -= dt;

    // Vênus participa do confronto: o cajado dela revela o núcleo por alguns instantes.
    if (this.venusAssistCooldown <= 0 && boss.openTimer <= 0) {
      boss.openTimer = 1.18;
      this.venusAssistCooldown = 4.4;
      this.venusAttackTimer = 0.42;
      this.showToast('Vênus abriu uma oportunidade com o cajado.');
    }

    // O Eco lança sussurros em direção ao Sol. É possível desviar deles.
    if (boss.attackCooldown <= 0) {
      const startX = boss.x - 18;
      const startY = boss.y - 17;
      const targetX = this.player.x;
      const targetY = this.player.y - 13;
      const vx = targetX - startX;
      const vy = targetY - startY;
      const length = Math.hypot(vx, vy) || 1;
      this.trustProjectiles.push({
        x: startX, y: startY,
        vx: (vx / length) * 54,
        vy: (vy / length) * 54,
        life: 4.2
      });
      boss.attackCooldown = 2.65;
      boss.pulseTimer = 0.34;
    }

    this.trustProjectiles = this.trustProjectiles.filter((projectile) => {
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      projectile.life -= dt;
      if (projectile.life <= 0 || projectile.x < 4 || projectile.x > GAME_WIDTH - 4 || projectile.y < 35 || projectile.y > GAME_HEIGHT) return false;
      if (Math.hypot(projectile.x - this.player.x, projectile.y - (this.player.y - 13)) < 10 && this.player.invulnerable <= 0) {
        this.player.hp -= 1;
        this.player.invulnerable = 1.0;
        this.player.brightness = Math.max(0.58, this.player.brightness - 0.025);
        this.player.x = Phaser.Math.Clamp(this.player.x - this.player.facing * 13, 20, 452);
        this.hpText.setText(`LUZ  ${'♥ '.repeat(Math.max(0, this.player.hp))}`);
        this.showToast('Um sussurro atingiu o fragmento. Continue se movendo.');
        if (this.player.hp <= 0) this.showDefeat();
        return false;
      }
      return true;
    });

    if (this.player.hp <= 0) return;
    this.venusX = Phaser.Math.Linear(this.venusX, 224, Math.min(1, dt * 1.4));
  }

  drawEntities() {
    this.entities.clear();
    this.effects.clear();
    this.snowflakes?.forEach((flake, i) => rect(this.effects, flake.x, flake.y, i % 5 === 0 ? 2 : 1, 2, 0xf1f6f3, 0.8));

    if (this.mode === 'trail') {
      this.enemies.forEach((enemy) => { if (enemy.alive) this.drawEnemy(enemy); });
      // As pegadas são pistas opcionais sobre alguém pequeno que passou antes.
      this.drawPawPrints(this.effects, [[306,187],[319,190],[332,193],[345,196]]);
    } else if (this.mode === 'memory') {
      this.memoryShards.forEach((shard, i) => {
        if (shard.collected) return;
        const pulse = Math.sin(this.time.now / 170 + i) * 2;
        this.effects.fillStyle(0xffd98a, 0.16); this.effects.fillCircle(shard.x, shard.y, 11 + pulse);
        rect(this.effects, shard.x - 2, shard.y - 5, 5, 10, 0xc9a6e8);
        rect(this.effects, shard.x - 4, shard.y - 1, 9, 3, 0xffe4a5);
        rect(this.effects, shard.x - 1, shard.y - 7, 3, 3, 0xfff2c2);
      });
      const allCollected = this.memoryShards.length > 0 && this.memoryShards.every((item) => item.collected);
      if (allCollected) {
        this.effects.fillStyle(0xffd98a, 0.18); this.effects.fillCircle(408, 157, 25 + Math.sin(this.time.now / 190) * 3);
        rect(this.effects, 404, 145, 8, 22, 0xffd783);
        rect(this.effects, 399, 152, 18, 7, 0xfff0b4);
      }
    } else if (this.mode === 'trust') {
      this.drawTrustBoss();
      this.trustProjectiles.forEach((projectile) => this.drawTrustProjectile(projectile));
      if (this.trustBoss?.openTimer > 0) {
        this.effects.fillStyle(0xffdf91, 0.18);
        this.effects.fillCircle(this.trustBoss.x, this.trustBoss.y - 15, 22 + Math.sin(this.time.now / 70) * 3);
      }
    }

    syncVenusSprite(this, Math.round(this.venusX), this.venusY + (Math.sin(this.time.now / 260) > 0.85 ? -1 : 0), 1.10, true, false, 0, this.venusAttackTimer > 0);
    if (this.venusAttackTimer > 0) {
      line(this.effects, this.venusX + 25, this.venusY + 19, this.venusX + 46, this.venusY + 5, 0xffe9b6, 3, 0.95);
      line(this.effects, this.venusX + 29, this.venusY + 23, this.venusX + 49, this.venusY + 9, 0xb9d7e8, 1, 1);
    }

    const bob = this.player.moving ? Math.sin(this.player.walkTime) * 1.5 : Math.sin(this.time.now / 430) * 0.6;
    if (this.player.invulnerable <= 0 || Math.floor(this.time?.now / 90) % 2 === 0) {
      syncSolSprite(this, Math.round(this.player.x - 15), Math.round(this.player.y - 36 + bob), 1.14, this.player.brightness, this.player.moving, this.player.walkTime, false, this.player.attackTimer > 0, this.player.backFacing, this.player.facing);
    }
    if (this.player.attackTimer > 0) {
      const ax = this.player.x + this.player.facing * 20;
      line(this.effects, ax - 5, this.player.y - 25, ax + this.player.facing * 12, this.player.y - 9, 0xfff0b3, 3, 0.95);
      line(this.effects, ax - 2, this.player.y - 21, ax + this.player.facing * 14, this.player.y - 6, 0xc9e5f1, 1, 1);
    }
  }

  drawTrustBoss() {
    const boss = this.trustBoss;
    if (!boss || boss.resolved) return;
    const g = this.entities;
    const x = Math.round(boss.x);
    const y = Math.round(boss.y + Math.sin(this.time.now / 230) * 2);
    const body = boss.hitFlash > 0 ? 0x9a789e : 0x49364f;
    // Silhueta do Eco: uma presença feita de névoa, sem rosto humano definido.
    g.fillStyle(0x171329, 0.28); g.fillEllipse(x, y + 5, 60, 17);
    g.fillStyle(0x382b4c, 0.88); g.fillEllipse(x, y - 11, 50, 44);
    g.fillStyle(body, 0.95); g.fillEllipse(x - 2, y - 16, 34, 35);
    rect(g, x - 20, y - 30, 8, 13, 0x49364f);
    rect(g, x + 10, y - 33, 9, 15, 0x49364f);
    rect(g, x - 15, y - 39, 7, 11, 0x5e4969);
    rect(g, x + 8, y - 42, 8, 10, 0x5e4969);
    // O núcleo só aparece quando Vênus cria uma abertura com o cajado.
    if (boss.openTimer > 0) {
      g.fillStyle(0xffdc8a, 0.28); g.fillCircle(x, y - 17, 14);
      rect(g, x - 5, y - 22, 10, 10, 0xffdb83);
      rect(g, x - 2, y - 25, 4, 16, 0xffefb6);
      rect(g, x - 8, y - 18, 16, 4, 0xffefb6);
    } else {
      rect(g, x - 9, y - 20, 5, 3, 0xc48ca9);
      rect(g, x + 5, y - 20, 5, 3, 0xc48ca9);
    }
    // Pequenos fragmentos flutuam ao redor do corpo.
    const orbit = this.time.now / 260;
    for (let i = 0; i < 4; i++) {
      const ox = x + Math.cos(orbit + i * Math.PI / 2) * 28;
      const oy = y - 17 + Math.sin(orbit + i * Math.PI / 2) * 13;
      rect(g, ox, oy, 4, 4, i % 2 ? 0x82628d : 0x9f7899, 0.8);
    }
    // Barra do chefe desenhada no mesmo Graphics: evita criar objetos a cada frame.
    rect(g, 184, 49, 112, 5, 0x171329, 0.9);
    rect(g, 185, 50, 110, 1, 0xc39ab0, 0.65);
    rect(g, 185, 51, Math.max(0, (boss.hp / 3) * 110), 3, 0xe4a6ba, 0.95);
  }

  drawTrustProjectile(projectile) {
    const g = this.effects;
    g.fillStyle(0x7e5b89, 0.22); g.fillCircle(projectile.x, projectile.y, 8);
    rect(g, projectile.x - 3, projectile.y - 3, 6, 6, 0x9b78a0);
    rect(g, projectile.x - 1, projectile.y - 5, 3, 3, 0xd1a6c0);
    rect(g, projectile.x - 1, projectile.y + 2, 3, 2, 0x4a354f);
  }

  drawEnemy(enemy) {
    const g = this.entities;
    const x = Math.round(enemy.x), y = Math.round(enemy.y);
    g.fillStyle(0x392642, 0.22); g.fillEllipse(x + 1, y + 2, 33, 11);
    const body = enemy.hitFlash > 0 ? 0xb887bd : 0x54415f;
    rect(g, x - 12, y - 17, 23, 15, body);
    rect(g, x - 8, y - 22, 13, 8, enemy.hitFlash > 0 ? 0xe2bdd6 : 0x725d83);
    rect(g, x - 7, y - 18, 3, 3, 0xf19b88);
    rect(g, x + 2, y - 18, 3, 3, 0xf19b88);
    rect(g, x - 17, y - 11, 7, 3, 0x44324e);
    rect(g, x + 9, y - 11, 7, 3, 0x44324e);
    rect(g, x - 12, y - 3, 3, 5, 0xe5d5d2);
    rect(g, x + 1, y - 3, 3, 5, 0xe5d5d2);
    if (enemy.marked) {
      // Marcas de mordida e garras: indícios de que Bob já protegeu essa trilha.
      rect(g, x + 3, y - 14, 2, 4, 0xd39d78);
      rect(g, x + 7, y - 13, 2, 4, 0xd39d78);
      rect(g, x + 11, y - 12, 2, 3, 0xd39d78);
      line(g, x - 7, y - 8, x - 2, y - 5, 0xe0b08a, 1, 0.9);
      line(g, x - 4, y - 10, x + 1, y - 7, 0xe0b08a, 1, 0.9);
    }
    rect(g, x - 15, y - 23, 4, 5, 0x4b385d);
    rect(g, x + 5, y - 23, 4, 5, 0x4b385d);
    if (enemy.hp === 1) rect(g, x - 12, y - 27, 5, 2, 0xffd28a, 0.8);
  }

  attack() {
    if (this.stageFinished || this.dialogueOpen || this.player.attackTimer > 0) return;
    if (this.mode === 'trust') {
      this.attackTrustBoss();
      return;
    }
    if (this.mode !== 'trail') return;
    this.player.attackTimer = 0.2;
    let hitSomething = false;
    this.enemies.forEach((enemy) => {
      if (!enemy.alive) return;
      const dx = enemy.x - this.player.x;
      const inFront = dx * this.player.facing >= -5 && dx * this.player.facing <= 43;
      if (inFront && Math.abs(enemy.y - this.player.y) < 31) {
        enemy.hp -= 1;
        enemy.hitFlash = 0.16;
        enemy.stagger = 0.22;
        hitSomething = true;
        if (enemy.hp <= 0) enemy.alive = false;
      }
    });
    const defeated = this.enemies.filter((enemy) => !enemy.alive).length;
    this.progressText.setText(`Criaturas: ${defeated} / 3`);
    if (hitSomething && defeated < 3) this.showToast('A criatura recuou. Continue com cuidado.');
    if (defeated > 0 && defeated < 3) this.showToast('Vênus percebe que a trilha está ficando mais tranquila...');
    if (defeated === 3) this.showToast('O caminho está livre. Vênus continua avançando.');
  }

  attackTrustBoss() {
    this.player.attackTimer = 0.2;
    const boss = this.trustBoss;
    if (!boss || boss.resolved) return;
    const dx = boss.x - this.player.x;
    const distance = Math.hypot(dx, (boss.y - 12) - this.player.y);
    const inFront = dx * this.player.facing >= -8 && dx * this.player.facing <= 70;
    if (distance > 66 || !inFront) {
      this.showToast('Aproxime-se com cuidado para alcançar o Eco.');
      return;
    }
    if (boss.openTimer <= 0) {
      this.showToast('O núcleo está protegido. Aguarde a abertura criada por Vênus.');
      return;
    }
    boss.hp -= 1;
    boss.hitFlash = 0.25;
    boss.openTimer = 0;
    this.player.brightness = Math.max(0.62, this.player.brightness - 0.012);
    this.progressText.setText(`Aberturas: ${3 - boss.hp} / 3`);
    if (boss.hp <= 0) {
      boss.resolved = true;
      this.resolveTrustEncounter();
    } else {
      this.showToast('O Eco recua. Vênus está preparando outra abertura.');
    }
  }

  interact() {
    if (this.stageFinished || this.dialogueOpen) return;
    if (this.mode === 'trail') this.interactTrail();
    else if (this.mode === 'memory') this.interactMemory();
    else if (this.mode === 'trust') this.interactTrust();
  }

  interactTrail() {
    const defeated = this.enemies.every((enemy) => !enemy.alive);
    const venusDistance = Math.hypot(this.player.x - (this.venusX + 14), this.player.y - (this.venusY + 22));
    const clueDistance = Math.hypot(this.player.x - 325, this.player.y - 190);

    if (!this.clueSeen && clueDistance < 31) {
      this.clueSeen = true;
      this.showDialogue([
        { speaker: 'NARRADOR', text: 'Pequenas pegadas atravessam a neve. Ao lado delas, uma criatura carrega marcas de mordidas e arranhões.' },
        { speaker: 'SOL', text: 'Alguém passou por aqui antes de mim...' },
        { speaker: 'NARRADOR', text: 'As marcas seguem adiante e desaparecem entre as árvores. Por enquanto, só resta a pista de que Vênus talvez não tenha estado tão sozinha quanto parecia.' }
      ], () => this.showToast('Você encontrou um vestígio misterioso na neve.'));
      return;
    }

    if (venusDistance >= 58) {
      this.showToast('Aproxime-se de Vênus, sem apressá-la.');
      return;
    }
    if (!defeated) {
      this.showToast('Ainda há criaturas por perto. Vênus continua seguindo com cautela.');
      return;
    }

    this.showDialogue([
      { speaker: 'VÊNUS', text: 'Você estava ali esse tempo todo?' },
      { speaker: 'SOL', text: 'Eu vi que o caminho estava difícil. Só tentei afastar as criaturas.' },
      { speaker: 'VÊNUS', text: 'Eu não pedi ajuda.' },
      { speaker: 'SOL', text: 'Eu sei. Não quero escolher por você. Posso seguir mais atrás, se preferir.' },
      { speaker: 'VÊNUS', text: 'Ainda não sei quem você é... nem se posso confiar. Mas pode continuar por enquanto.' },
      { speaker: 'NARRADOR', text: 'Vênus retoma a caminhada por vontade própria. O Sol permanece por perto, respeitando o espaço que ela pediu.' }
    ], () => this.startMemorySection());
  }

  startMemorySection() {
    this.mode = 'memory';
    this.cameras.main.flash(500, 196, 177, 230, false);
    this.drawMemoryBackground();
    this.player.x = 57;
    this.player.y = 174;
    this.player.facing = 1;
    this.venusX = 223;
    this.venusY = 143;
    this.venusTargetX = 292;
    this.memoryShards = [
      { x: 142, y: 173, collected: false },
      { x: 249, y: 163, collected: false },
      { x: 350, y: 177, collected: false }
    ];
    this.objectiveText.setText('OBJETIVO · LEMBRANÇA');
    this.progressText.setText('Ecos: 0 / 3');
    this.hintText.setText('Aproxime-se dos três ecos de luz para reuni-los.');
    this.showToast('Um brilho antigo repousa no Observatório Congelado.');
    this.drawEntities();
  }

  interactMemory() {
    const collected = this.memoryShards.length > 0 && this.memoryShards.every((item) => item.collected);
    if (!collected) {
      this.showToast('Ainda faltam ecos da lembrança. Explore o observatório.');
      return;
    }
    const altarDistance = Math.hypot(this.player.x - 408, this.player.y - 160);
    if (altarDistance > 48) {
      this.showToast('O cristal está aceso. Aproxime-se dele.');
      return;
    }
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Os três ecos se unem. Uma lembrança se abre dentro do cristal.' },
      { speaker: 'VÊNUS', text: 'Eu estava tentando alcançar algo que significava muito pra mim. Tinha me esforçado tanto... mas estava com medo de não conseguir.' },
      { speaker: 'NARRADOR', text: 'Naquele momento, Vênus se sentiu só. Então percebeu uma pequena luz ao longe: alguém que torcia por ela, mesmo sem saber como chegar mais perto.' },
      { speaker: 'VÊNUS', text: 'Eu não precisava que alguém fizesse por mim. Só fez diferença perceber que alguém estava ali.' },
      { speaker: 'SOL', text: 'Eu posso torcer por você. E posso aprender quando você quiser que eu caminhe ao seu lado.' },
      { speaker: 'NARRADOR', text: 'A lembrança não apaga os medos. Mas devolve a Vênus uma parte importante da própria história.' }
    ], () => this.startTrustSection());
  }

  showDialogue(lines, onComplete = () => this.finishStage()) {
    if (this.dialogueOpen) return;
    this.dialogueOpen = true;
    let index = 0;
    const modal = this.add.container(0, 0).setDepth(30);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.58).setInteractive();
    const frame = panel(this, 20, 174, 440, 82, 0.98);
    const speaker = this.add.text(32, 183, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#ffcf78' });
    const body = this.add.text(32, 201, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#fff0d7', wordWrap: { width: 390 }, lineSpacing: 2 });
    const action = this.add.text(443, 243, 'SEGUIR ▶', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe6a8' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, speaker, body, action]);
    const render = () => {
      speaker.setText(lines[index].speaker);
      body.setText(lines[index].text);
      action.setText(index === lines.length - 1 ? 'CONCLUIR ▶' : 'CONTINUAR ▶');
    };
    const keyboardNext = () => next();
    let closed = false;
    const finish = () => {
      if (closed) return;
      closed = true;
      this.input.keyboard.off('keydown-SPACE', keyboardNext);
      this.input.keyboard.off('keydown-ENTER', keyboardNext);
      modal.destroy(true);
      this.dialogueOpen = false;
      onComplete();
    };
    const next = () => {
      if (closed) return;
      if (index < lines.length - 1) { index += 1; render(); }
      else finish();
    };
    action.on('pointerdown', (pointer, localX, localY, event) => {
      event?.stopPropagation?.();
      next();
    });
    shade.on('pointerdown', next);
    this.input.keyboard.on('keydown-SPACE', keyboardNext);
    this.input.keyboard.on('keydown-ENTER', keyboardNext);
    render();
  }

  startTrustSection() {
    this.mode = 'trust';
    this.stageFinished = false;
    this.cameras.main.flash(650, 118, 101, 151, false);
    this.drawTrustBackground();
    this.player.x = 70;
    this.player.y = 174;
    this.player.facing = 1;
    this.player.invulnerable = 0;
    this.venusX = 224;
    this.venusY = 143;
    this.venusTargetX = 224;
    this.trustBoss = {
      x: 392, y: 163, hp: 3, openTimer: 0,
      attackCooldown: 2.0, pulseTimer: 0, hitFlash: 0, resolved: false
    };
    this.trustProjectiles = [];
    this.venusAssistCooldown = 2.0;
    this.trustOptionalTalk = false;
    this.objectiveText.setText('OBJETIVO · CONFIANÇA');
    this.progressText.setText('Aberturas: 0 / 3');
    this.hintText.setText('J: atacar quando Vênus revelar o núcleo · E: conversar');
    this.drawEntities();
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Ao deixar o Observatório, as vozes que acompanhavam Vênus se juntam numa sombra diante do caminho.' },
      { speaker: 'ECO', text: 'Você ainda não conhece essa pessoa. Por que deveria confiar?' },
      { speaker: 'VÊNUS', text: 'Eu ouvi essas palavras tantas vezes... Às vezes, até quando quero acreditar, o medo fala primeiro.' },
      { speaker: 'SOL', text: 'Não vou pedir que confie em mim agora. Só quero respeitar seu tempo e continuar aprendendo.' },
      { speaker: 'NARRADOR', text: 'Vênus ergue o cajado. Ela não espera que o Sol lute por ela: juntos, os dois procuram uma abertura para atravessar a sombra.' }
    ], () => this.showToast('Observe o cajado de Vênus: ele revelará o núcleo por instantes.'));
  }

  interactTrust() {
    if (this.trustBoss?.resolved) return;
    const distance = Math.hypot(this.player.x - (this.venusX + 14), this.player.y - (this.venusY + 20));
    if (distance > 72) {
      this.showToast('Vênus está mais adiante. Aproxime-se sem invadir seu espaço.');
      return;
    }
    if (this.trustOptionalTalk) {
      this.showToast('Vênus mantém o olhar no caminho. O momento certo virá.');
      return;
    }
    this.trustOptionalTalk = true;
    this.showDialogue([
      { speaker: 'VÊNUS', text: 'Eu ainda tenho receio. Não é algo que desaparece só porque alguém parece gentil.' },
      { speaker: 'SOL', text: 'Eu entendo. Não preciso de uma resposta hoje.' },
      { speaker: 'VÊNUS', text: 'Então continue mostrando com suas atitudes. Eu vou observar no meu tempo.' }
    ], () => this.showToast('O caminho continua aberto. A escolha e o ritmo são de Vênus.'));
  }

  resolveTrustEncounter() {
    if (this.trustResolved) return;
    this.trustResolved = true;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Com a última abertura, o Eco se desfaz em pequenos flocos escuros. Não foi apagado: perdeu força e recuou.' },
      { speaker: 'VÊNUS', text: 'Ele ainda pode voltar?' },
      { speaker: 'SOL', text: 'Talvez. Não quero prometer que tudo vai desaparecer. Posso continuar aprendendo a caminhar ao seu lado, se você quiser.' },
      { speaker: 'VÊNUS', text: 'Ainda tenho medo. Mas hoje eu escolho deixar você caminhar um pouco mais perto.' },
      { speaker: 'NARRADOR', text: 'A confiança não nasceu de uma promessa. Começou com constância, respeito e uma escolha que Vênus fez por si mesma.' }
    ], () => this.finishTrust());
  }

  finishTrust() {
    this.stageFinished = true;
    this.objectiveText.setText('PRIMEIRO FRAGMENTO');
    this.progressText.setText('1 / 5');
    const modal = this.add.container(0, 0).setDepth(35);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.78);
    const frame = panel(this, 43, 48, 394, 174, 0.98);
    const glow = this.add.circle(240, 91, 17, 0xffd783, 0.18);
    const crystal = this.add.rectangle(240, 88, 11, 22, 0xffd783).setAngle(45);
    const title = this.add.text(240, 119, 'O PRIMEIRO FRAGMENTO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '13px', color: '#ffe0a0' }).setOrigin(0.5);
    const body = this.add.text(240, 148, 'Vênus recuperou uma parte de sua essência.\nEla escolheu continuar — no próprio ritmo.\nA jornada ainda tem quatro caminhos pela frente.', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#f7e9d1', align: 'center', lineSpacing: 5 }).setOrigin(0.5);
    const replay = this.add.text(105, 199, 'REPETIR', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const next = this.add.text(240, 199, 'CONTINUAR ▶', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0bd', backgroundColor: '#80575a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const menu = this.add.text(375, 199, 'MENU', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, glow, crystal, title, body, replay, next, menu]);
    replay.on('pointerdown', () => this.scene.restart());
    next.on('pointerdown', () => navigateToScene('SecondStageScene', undefined, this));
    menu.on('pointerdown', () => returnToMainMenu(this));
  }

  finishMemory() {
    this.stageFinished = true;
    this.objectiveText.setText('LEMBRANÇA RECUPERADA');
    this.progressText.setText('A PRIMEIRA LUZ');
    const modal = this.add.container(0, 0).setDepth(35);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.76);
    const frame = panel(this, 43, 55, 394, 160, 0.98);
    const title = this.add.text(240, 79, 'A PRIMEIRA LUZ', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '14px', color: '#ffe0a0' }).setOrigin(0.5);
    const body = this.add.text(240, 119, 'Vênus recuperou uma lembrança importante.\nO caminho continua sendo dela — agora,\nela sabe que há alguém torcendo por perto.', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#f7e9d1', align: 'center', lineSpacing: 6 }).setOrigin(0.5);
    const replay = this.add.text(154, 187, 'REPETIR TRECHO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const menu = this.add.text(326, 187, 'VOLTAR AO MENU', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, title, body, replay, menu]);
    replay.on('pointerdown', () => this.scene.restart());
    menu.on('pointerdown', () => returnToMainMenu(this));
  }

  showDefeat() {
    if (this.dialogueOpen || this._defeatShown) return;
    this.dialogueOpen = true;
    this._defeatShown = true;
    // O botão é HTML nativo, como os botões de capítulos e pausa.
    // Isso torna o retry confiável com mouse, trackpad e toque em iOS/Android.
    if (!showDefeatOverlay(this)) {
      // Fallback visual caso a camada HTML não esteja disponível.
      const modal = this.add.container(0, 0).setDepth(35);
      const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.76);
      const frame = panel(this, 70, 77, 340, 116, 0.98);
      const title = this.add.text(240, 101, 'A LUZ OSCILOU', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '13px', color: '#ffe0a0' }).setOrigin(0.5);
      const body = this.add.text(240, 133, 'O fragmento precisa recuperar o fôlego.\nTente novamente, com calma.', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#f7e9d1', align: 'center', lineSpacing: 5 }).setOrigin(0.5);
      const retry = this.add.text(240, 171, 'TENTAR NOVAMENTE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 9, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      modal.add([shade, frame, title, body, retry]);
      retry.on('pointerdown', () => restartCurrentScene(this));
    }
  }

  showToast(message) {
    if (this.toast?.active) this.toast.destroy();
    const toast = this.add.text(240, 54, message, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d7',
      backgroundColor: '#382c35', padding: { x: 7, y: 5 }, align: 'center', wordWrap: { width: 340 }
    }).setOrigin(0.5).setDepth(15);
    this.toast = toast;
    // Cada temporizador fecha apenas a mensagem que criou, nunca um aviso mais novo.
    this.time.delayedCall(2600, () => {
      if (toast.active) toast.destroy();
      if (this.toast === toast) this.toast = null;
    });
  }
}


/*
 * FASE 2 — APENAS EU
 * Floresta em que as criaturas sussurram, mas não atacam fisicamente.
 * As pequenas gentilezas são opcionais: Vênus segue caminhando por conta própria.
 */
class SecondStageScene extends Phaser.Scene {
  constructor() { super('SecondStageScene'); }

  preload() { preloadBackground(this, 'bg-forest'); }

  create() {
    this.player = { x: 54, y: 174, speed: 68, facing: 1, backFacing: false, brightness: 0.61, moving: false, walkTime: 0 };
    this.venusX = 96;
    this.venusY = 143;
    this.venusSpeed = 5.7;
    this.venusChanged = false;
    this.dialogueOpen = false;
    this.stageFinished = false;
    this.finalSequenceStarted = false;
    this.elapsed = 0;
    this.touch = { left: false, right: false, up: false, down: false };
    this.actions = { branch: false, shelter: false, gift: false };
    this.branchNoticed = false;
    this.shelterNoticed = false;
    this.giftNoticed = false;
    this.giftCardOpen = false;
    this.whispers = [
      { x: 196, y: 92, text: 'Você já se machucou antes.' , quiet: false },
      { x: 300, y: 78, text: 'Todo gesto esconde algo.' , quiet: false },
      { x: 393, y: 97, text: 'É mais seguro ficar só.' , quiet: false }
    ];
    this.rain = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 37) % GAME_WIDTH,
      y: (i * 29) % 195,
      speed: 36 + (i % 6) * 7,
      length: 3 + (i % 3)
    }));

    placeBackground(this, 'bg-forest');
    this.backgroundGraphics = this.add.graphics();
    this.entities = this.add.graphics();
    this.effects = this.add.graphics();
    createHeroSpriteObjects(this);
    this.drawForestBackground();
    this.drawHUD();
    // As etiquetas pertencem à floresta (Fase 2), pois dependem da lista
    // this.whispers criada acima. Mantê-las aqui evita travar a entrada no gelo.
    this.whisperLabels = this.whispers.map((whisper) => this.add.text(whisper.x, whisper.y - 29, whisper.text, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#d9cbd7', backgroundColor: '#17212a',
      padding: { x: 3, y: 2 }, wordWrap: { width: 85 }, align: 'center'
    }).setOrigin(0.5).setDepth(4));
    const promptStyle = {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', fontStyle: 'bold',
      color: '#fff4cf', backgroundColor: '#25372e', padding: { x: 4, y: 3 },
      stroke: '#18231f', strokeThickness: 2, align: 'center'
    };
    this.pathPrompts = {
      branch: this.add.text(139, 113, 'MADEIRA NA TRILHA\nE · AFASTAR', promptStyle).setOrigin(0.5).setDepth(12),
      shelter: this.add.text(316, 99, 'FOLHAS LARGAS\nE · PREPARAR', promptStyle).setOrigin(0.5).setDepth(12).setVisible(false),
      gift: this.add.text(374, 119, 'DOCE + BILHETE\nE · VER', promptStyle).setOrigin(0.5).setDepth(12).setVisible(false)
    };
    this.drawEntities();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E');
    this.input.keyboard.on('keydown-E', () => this.interact());
    this.createTouchControls();
    addSceneMenuButton(this);

    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Depois do gelo, Sol e Vênus chegam a uma floresta onde a chuva parece não terminar.' },
      { speaker: 'NARRADOR', text: 'As criaturas estão escondidas entre as árvores. Elas não avançam com garras ou dentes: deixam palavras no ar, como lembranças que insistem em voltar.' },
      { speaker: 'SUSSURROS', text: 'Confiar em alguém pode ser o começo de outra ferida.' },
      { speaker: 'VÊNUS', text: 'Eu conheço esse caminho. Vou continuar.' },
      { speaker: 'SOL', text: 'Eu vou seguir por perto. Não preciso que você pare por minha causa.' },
      { speaker: 'NARRADOR', text: 'Vênus começa a caminhar. O Sol percebe que pode tornar o caminho um pouco mais leve — sem tomar a caminhada dela para si.' }
    ], () => this.showToast('Acompanhe Vênus. E: interagir com pequenos pontos do caminho.'));
  }

  drawForestBackground() {
    const g = this.backgroundGraphics;
    g.clear();
    placeBackground(this, 'bg-forest');
    return;
    drawSky(g, 'dark', 207);
    // Copa de árvores em camadas, com pequenos recortes de luz entre os galhos.
    rect(g, 0, 0, GAME_WIDTH, 145, 0x101d2b, 0.35);
    const trees = [
      [8, 36, 30, 146], [64, 12, 24, 168], [116, 46, 32, 134],
      [181, 20, 25, 160], [238, 38, 34, 145], [311, 8, 28, 167],
      [370, 34, 32, 146], [438, 15, 30, 164]
    ];
    trees.forEach(([x, y, w, h], i) => {
      rect(g, x + Math.floor(w * 0.38), y + 35, Math.max(5, Math.floor(w * 0.28)), h - 30, i % 2 ? 0x302b39 : 0x26313a);
      rect(g, x, y + 12, w, 28, i % 2 ? 0x1b3b3d : 0x203a38);
      rect(g, x - 8, y + 27, w + 14, 23, i % 2 ? 0x244849 : 0x1c4140);
      rect(g, x + 5, y + 4, w - 4, 17, 0x31584b, 0.72);
      rect(g, x + 9, y + 17, 3, 3, 0x8c9a70, 0.38);
    });
    // Luz distante e caminho úmido.
    g.fillStyle(0x789c8a, 0.08); g.fillCircle(420, 104, 54);
    rect(g, 0, 176, GAME_WIDTH, 94, 0x263d3c);
    rect(g, 0, 177, GAME_WIDTH, 5, 0x52736a, 0.8);
    rect(g, 0, 194, GAME_WIDTH, 76, 0x1b302f, 0.62);
    // Faixas de lama e pequenas folhas sobre o chão.
    for (let i = 0; i < 55; i++) {
      const x = (i * 47 + 11) % GAME_WIDTH;
      const y = 188 + ((i * 23) % 73);
      rect(g, x, y, i % 4 === 0 ? 5 : 2, 2, i % 2 ? 0x587366 : 0x3b5750, 0.7);
    }
    // Troncos caídos e pequenos cogumelos.
    rect(g, 110, 184, 43, 5, 0x684a3e);
    rect(g, 118, 181, 11, 3, 0x9a7051);
    rect(g, 339, 188, 25, 4, 0x74503e);
    rect(g, 83, 172, 4, 5, 0xd48d9e);
    rect(g, 80, 171, 10, 2, 0xe8b2bd);
    rect(g, 321, 176, 4, 5, 0xd48d9e);
    rect(g, 318, 175, 10, 2, 0xe8b2bd);

    // Jardim no fim da trilha: ainda quase apagado até Vênus chegar.
    this.drawFlower(g, 430, 177, 0xc18aa9, false);
    this.drawFlower(g, 448, 184, 0x7e9cc2, false);
    this.drawFlower(g, 414, 189, 0xd7a35d, false);
    // Pequenas pegadas seguem para o fundo da floresta: a pista de Bob continua viva.
    this.drawPawPrints(g, [[70,218],[82,221],[94,224],[106,227],[118,230]]);
  }

  drawPawPrints(g, points) {
    points.forEach(([x, y], i) => {
      const a = 0.62 - i * 0.045;
      rect(g, x, y, 3, 3, 0x9a8975, a);
      rect(g, x - 3, y - 3, 2, 2, 0x9a8975, a);
      rect(g, x + 4, y - 3, 2, 2, 0x9a8975, a);
      rect(g, x + 1, y - 6, 2, 2, 0x9a8975, a);
    });
  }

  drawFlower(g, x, y, color, bright = true) {
    const alpha = bright ? 1 : 0.42;
    rect(g, x - 1, y - 7, 3, 5, color, alpha);
    rect(g, x - 5, y - 4, 4, 3, color, alpha);
    rect(g, x + 2, y - 4, 4, 3, color, alpha);
    rect(g, x - 2, y - 2, 5, 4, 0xffd88a, alpha);
    rect(g, x, y + 2, 2, 7, 0x6b8d63, alpha);
  }

  drawHUD() {
    panel(this, 8, 8, 145, 31, 0.9).setDepth(5);
    this.add.text(16, 13, 'SOL · LUZ EM APRENDIZADO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#ffe2a0' }).setDepth(6);
    this.lightText = this.add.text(16, 25, 'LUZ  ● ● ●', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    panel(this, 344, 8, 128, 31, 0.9).setDepth(5);
    this.add.text(352, 13, 'APENAS EU', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe2a0' }).setDepth(6);
    this.progressText = this.add.text(352, 25, 'Gestos: 0 / 3', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    this.hintText = this.add.text(240, 207, 'WASD / SETAS: mover   E: interagir', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#e4e9d8', backgroundColor: '#1a302e', padding: { x: 5, y: 3 }
    }).setOrigin(0.5).setDepth(6);
  }

  createTouchControls() {
    if (!isTouchDevice()) return;
    this.touchControls = [];
    const addButton = (label, x, y, key, repeat = true) => {
      const bg = this.add.graphics().setDepth(10);
      const draw = (down) => {
        bg.clear();
        bg.fillStyle(down ? 0x7e9b82 : 0x172d2a, down ? 0.92 : 0.72);
        bg.fillRoundedRect(x - 14, y - 12, 28, 24, 4);
        bg.lineStyle(1, 0xd8c28a, 0.85); bg.strokeRoundedRect(x - 14, y - 12, 28, 24, 4);
      };
      draw(false);
      this.add.text(x, y, label, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '11px', color: '#fff0d0' }).setOrigin(0.5).setDepth(11);
      const hit = this.add.rectangle(x, y, 36, 32, 0xffffff, 0.001).setDepth(12).setInteractive();
      hit.on('pointerdown', () => { draw(true); if (repeat) this.touch[key] = true; else this.interact(); });
      const release = () => { draw(false); if (repeat) this.touch[key] = false; };
      hit.on('pointerup', release);
      hit.on('pointerupoutside', release);
      this.touchControls.push({ key, repeat, release });
    };
    addButton('◀', 34, 243, 'left');
    addButton('▶', 70, 243, 'right');
    addButton('▲', 52, 216, 'up');
    addButton('▼', 52, 245, 'down');
    addButton('AÇÃO', 414, 238, 'interact', false);
  }

  update(time, delta) {
    if (this.stageFinished || this.dialogueOpen || this.giftCardOpen) return;
    const dt = Math.min(delta / 1000, 0.04);
    this.elapsed += dt;
    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touch.right;
    const up = this.cursors.up.isDown || this.keys.W.isDown || this.touch.up;
    const down = this.cursors.down.isDown || this.keys.S.isDown || this.touch.down;
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    this.player.moving = dx !== 0 || dy !== 0;
    if (Math.abs(dy) > Math.abs(dx)) this.player.backFacing = dy < 0;
    else if (dx !== 0) this.player.backFacing = false;
    if (dx !== 0) this.player.facing = Math.sign(dx);
    if (this.player.moving) this.player.walkTime += dt * 10;
    this.player.x = Phaser.Math.Clamp(this.player.x + dx * this.player.speed * dt, 18, 458);
    this.player.y = Phaser.Math.Clamp(this.player.y + dy * this.player.speed * dt, 151, 190);
    if (dx) this.player.facing = Math.sign(dx);

    // Vênus continua conduzindo a própria jornada. A madeira cria apenas uma
    // pausa curta e compreensível no caminho; depois que Sol abre a passagem,
    // ela retoma o passo por decisão própria.
    if (this.venusX < 408) {
      const stoppedByWood = this.branchNoticed && !this.actions.branch && this.venusX >= 134;
      if (!stoppedByWood) {
        const slowPatch = (this.venusX > 175 && this.venusX < 194) || (this.venusX > 286 && this.venusX < 304);
        this.venusX = Math.min(408, this.venusX + this.venusSpeed * dt * (slowPatch ? 0.48 : 1));
      }
    }

    // Vênus identifica os pontos do caminho em voz alta; o jogo também destaca
    // visualmente o objeto correspondente para o jogador saber onde interagir.
    if (!this.branchNoticed && this.venusX >= 126) {
      this.branchNoticed = true;
      this.showDialogue([
        { speaker: 'VÊNUS', text: 'Tem uma madeira caída bem no meio da trilha. Não consigo passar por aqui sem tomar cuidado.' },
        { speaker: 'SOL', text: 'Posso afastá-la, se você quiser. Não precisa interromper sua caminhada por minha causa.' },
        { speaker: 'NARRADOR', text: 'A madeira recebe um brilho dourado discreto. Sol espera perto, sem apressar Vênus.' }
      ], () => this.showToast('A madeira está destacada. Aproxime-se dela e pressione E / AÇÃO.'));
      return;
    }
    if (this.actions.branch && !this.shelterNoticed && this.venusX >= 220) {
      this.shelterNoticed = true;
      this.showDialogue([
        { speaker: 'VÊNUS', text: 'A chuva está ficando mais forte. Uma cobertura de folhas por esse trecho ajudaria bastante...' },
        { speaker: 'SOL', text: 'Vou reunir algumas folhas largas e deixar a passagem protegida. Você decide se quer caminhar por baixo.' }
      ], () => this.showToast('As folhas largas estão destacadas perto da trilha.'));
      return;
    }
    if (this.venusX >= 326 && !this.giftNoticed) {
      this.giftNoticed = true;
      this.showDialogue([
        { speaker: 'VÊNUS', text: 'Parece que há alguma coisinha perto daquele tronco...' },
        { speaker: 'NARRADOR', text: 'Um pequeno embrulho colorido repousa no caminho, ao lado de um lírio e de um bilhete.' }
      ], () => this.showToast('Aproxime-se do embrulho para ver o bilhete.'));
      return;
    }

    this.rain.forEach((drop) => {
      drop.y += drop.speed * dt;
      drop.x -= 8 * dt;
      if (drop.y > 194) { drop.y = 48; drop.x = (drop.x + 103) % GAME_WIDTH; }
      if (drop.x < 0) drop.x = GAME_WIDTH;
    });

    // As vozes acompanham o ambiente, mas não causam dano nem controlam Vênus.
    this.whispers.forEach((whisper, i) => {
      whisper.y = [92, 78, 97][i] + Math.sin(this.elapsed * 1.2 + i) * 2;
      const label = this.whisperLabels[i];
      label.setPosition(whisper.x, whisper.y - 29);
      label.setVisible(!whisper.quiet);
    });
    this.updateProgress();
    this.drawEntities();
    this.checkGardenArrival();
  }

  updateProgress() {
    const done = Object.values(this.actions).filter(Boolean).length;
    this.progressText.setText(`Gestos: ${done} / 3`);
    const light = Math.max(0.48, this.player.brightness);
    const blocks = Math.max(1, Math.round(light * 4));
    this.lightText.setText(`LUZ  ${'● '.repeat(blocks).trim()}`);
  }

  interact() {
    if (this.stageFinished || this.dialogueOpen || this.finalSequenceStarted || this.giftCardOpen) return;
    const points = [
      { id: 'branch', x: 140, y: 182, radius: 54 },
      { id: 'shelter', x: 316, y: 177, radius: 62 },
      { id: 'gift', x: 374, y: 182, radius: 56 }
    ];
    const nearest = points
      .map((point) => ({ ...point, distance: Math.hypot(this.player.x - point.x, this.player.y - point.y) }))
      .sort((a, b) => a.distance - b.distance)[0];

    if (nearest && nearest.distance <= nearest.radius && !this.actions[nearest.id]) {
      if (nearest.id === 'branch') this.helpWithBranch();
      else if (nearest.id === 'shelter') this.prepareShelter();
      else this.leaveGift();
      return;
    }

    const venusDistance = Math.hypot(this.player.x - (this.venusX + 12), this.player.y - (this.venusY + 17));
    if (!this.spokeWithVenus && venusDistance < 65) {
      this.spokeWithVenus = true;
      this.showDialogue([
        { speaker: 'VÊNUS', text: 'Você não precisa tentar resolver tudo que aparece no caminho.' },
        { speaker: 'SOL', text: 'Eu sei. Estou aprendendo a perceber o que ajuda — e o que só seria uma vontade minha.' },
        { speaker: 'VÊNUS', text: 'Eu vou continuar caminhando. Só... não transforme sua presença em uma cobrança.' },
        { speaker: 'SOL', text: 'Não vou pedir nada em troca.' }
      ], () => this.showToast('Vênus continua por conta própria. Sol segue por perto.'));
      return;
    }

    if (this.venusX >= 408 && venusDistance < 90) {
      this.beginGardenSequence();
      return;
    }
    this.showToast('Aproxime-se dos pequenos pontos do caminho ou continue acompanhando Vênus.');
  }

  helpWithBranch() {
    this.actions.branch = true;
    this.player.brightness = Math.max(0.48, this.player.brightness - 0.035);
    this.whispers[0].quiet = true;
    this.showDialogue([
      { speaker: 'SOL', text: 'Vou tirar essa madeira do caminho. Assim a passagem fica livre, e você continua no seu ritmo.' },
      { speaker: 'NARRADOR', text: 'Sol apoia as mãos na madeira, afasta o tronco para a lateral e deixa o caminho aberto.' },
      { speaker: 'VÊNUS', text: 'Eu estava tentando encontrar um jeito de passar... Obrigada por facilitar a trilha.' },
      { speaker: 'SOL', text: 'Não precisa agradecer. Eu só quis tornar esse pedaço um pouco mais leve.' }
    ], () => this.showToast('A passagem está livre. Vênus retoma a caminhada.'));
  }

  prepareShelter() {
    this.actions.shelter = true;
    this.player.brightness = Math.max(0.48, this.player.brightness - 0.035);
    this.whispers[1].quiet = true;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Sol reúne folhas largas e galhos flexíveis. Aos poucos, monta uma cobertura que acompanha o restante da trilha.' },
      { speaker: 'SOL', text: 'Agora a chuva não precisa cair sobre todo o caminho. Você pode usar a cobertura se quiser.' },
      { speaker: 'VÊNUS', text: 'Ela cobre quase todo o trecho... Você pensou em deixar espaço para eu continuar andando.' },
      { speaker: 'NARRADOR', text: 'A cobertura se estende sobre a passagem. Vênus escolhe seguir por baixo dela, protegida da chuva.' }
    ], () => this.showToast('A cobertura de folhas agora protege o restante da trilha.'));
  }

  leaveGift() {
    this.actions.gift = true;
    this.player.brightness = Math.max(0.48, this.player.brightness - 0.035);
    this.whispers[2].quiet = true;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Perto de um tronco, Sol deixa um lírio, alguns docinhos e um pequeno bilhete.' },
      { speaker: 'SOL', text: 'Não precisa responder. É só um carinho que eu quis deixar pelo caminho.' },
      { speaker: 'NARRADOR', text: 'O presente fica ali, sem cobrança e sem expectativa. Vênus pode abri-lo quando quiser.' }
    ], () => this.showGiftCard());
  }

  showGiftCard() {
    if (this.giftCardOpen) return;
    this.giftCardOpen = true;
    const modal = this.add.container(0, 0).setDepth(70);
    const shade = this.add.rectangle(240, 135, GAME_WIDTH, GAME_HEIGHT, 0x080912, 0.78).setInteractive();
    const outer = panel(this, 53, 48, 374, 174, 0.99);
    const title = this.add.text(240, 61, 'UM DOCE LEMBRETE', {
      fontFamily: 'Georgia, serif', fontSize: '13px', color: '#ffe5aa',
      stroke: '#332335', strokeThickness: 2
    }).setOrigin(0.5);

    // Pequena ilustração pixelada dos docinhos e do lírio, como se estivessem
    // apoiados sobre uma bandeja de madeira ao lado do bilhete.
    const sweets = this.add.graphics();
    rect(sweets, 76, 103, 112, 78, 0x5a3e39, 0.98);
    rect(sweets, 79, 106, 106, 72, 0x9a6c4d, 0.98);
    rect(sweets, 82, 109, 100, 5, 0xc18c5c, 0.9);
    // Doce rosa embrulhado.
    rect(sweets, 91, 132, 28, 17, 0xc85d88);
    rect(sweets, 86, 136, 7, 9, 0xf0b2c5); rect(sweets, 117, 136, 7, 9, 0xf0b2c5);
    rect(sweets, 98, 126, 14, 7, 0xf3a5c0); rect(sweets, 100, 133, 5, 15, 0xf4d18a);
    // Doce dourado.
    rect(sweets, 137, 144, 25, 15, 0xe2b457);
    rect(sweets, 132, 147, 6, 8, 0xffdf91); rect(sweets, 161, 147, 6, 8, 0xffdf91);
    rect(sweets, 143, 139, 13, 5, 0xf4d38b);
    // Lírio pequeno.
    rect(sweets, 105, 158, 2, 12, 0x6c9569);
    rect(sweets, 100, 154, 5, 4, 0xf5e8ec); rect(sweets, 107, 152, 5, 5, 0xf5e8ec);
    rect(sweets, 103, 151, 5, 5, 0xffdca1);

    const note = panel(this, 202, 91, 205, 103, 0.98);
    const noteTitle = this.add.text(304, 103, 'UM BILHETE PARA VOCÊ', {
      fontFamily: 'Georgia, serif', fontSize: '9px', color: '#ffe0a2'
    }).setOrigin(0.5);
    const noteBody = this.add.text(304, 143,
      'Estou junto com você.\nVocê não está sozinha.\nSe precisar, pode me chamar.\n\n— Sol', {
        fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d8',
        align: 'center', lineSpacing: 3, wordWrap: { width: 176 }
      }).setOrigin(0.5);
    const close = this.add.text(240, 205, 'FECHAR CARTINHA', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0bd',
      backgroundColor: '#6b4a46', padding: { x: 10, y: 5 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, outer, title, sweets, note, noteTitle, noteBody, close]);

    const finish = () => {
      if (!this.giftCardOpen) return;
      this.giftCardOpen = false;
      this.input.keyboard.off('keydown-ENTER', finish);
      this.input.keyboard.off('keydown-SPACE', finish);
      modal.destroy(true);
      this.showToast('O bilhete ficou ali, caso Vênus queira guardá-lo.');
    };
    close.on('pointerdown', (pointer, localX, localY, event) => { event?.stopPropagation?.(); finish(); });
    shade.on('pointerdown', finish);
    this.input.keyboard.on('keydown-ENTER', finish);
    this.input.keyboard.on('keydown-SPACE', finish);
  }

  checkGardenArrival() {
    if (this.finalSequenceStarted || this.venusX < 408) return;
    const distance = Math.hypot(this.player.x - (this.venusX + 12), this.player.y - (this.venusY + 17));
    if (distance < 88) {
      this.beginGardenSequence();
    } else if (!this.arrivalHintShown) {
      this.arrivalHintShown = true;
      this.showToast('Vênus chegou a um pequeno jardim. Acompanhe-a até lá.');
    }
  }

  beginGardenSequence() {
    if (this.finalSequenceStarted) return;
    this.finalSequenceStarted = true;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'A floresta se abre em um jardim escondido. Girassóis, lírios, rosas e uma pequena flor azul resistem à chuva.' },
      { speaker: 'VÊNUS', text: 'Eu percebi os pequenos gestos. Você não tentou me apressar, nem pediu que eu agradecesse.' },
      { speaker: 'SOL', text: 'Eu ainda estou aprendendo. Às vezes, cuidar é só deixar algo bom disponível e respeitar a escolha do outro.' },
      { speaker: 'NARRADOR', text: 'No centro do jardim, Vênus encontra o segundo fragmento. Ela mesma estende a mão e o recolhe.' },
      { speaker: 'VÊNUS', text: 'Quero continuar caminhando. Mas esse vestido já não acompanha o que preciso fazer.' }
    ], () => this.transformVenusOutfit());
  }

  transformVenusOutfit() {
    this.venusChanged = true;
    this.player.brightness = Math.max(0.46, this.player.brightness - 0.025);
    this.cameras.main.flash(650, 216, 177, 221, false);
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Vênus reúne o tecido do vestido, rasga a parte que limita seus movimentos e transforma o que resta em uma veste leve, flexível e pronta para a jornada.' },
      { speaker: 'NARRADOR', text: 'Ela não deixa de ser quem era. Apenas escolhe uma forma que combina melhor com o caminho que decidiu percorrer.' },
      { speaker: 'SOL', text: 'Você encontrou seu próprio jeito de seguir.' },
      { speaker: 'VÊNUS', text: 'Sim. E ainda sou eu quem escolhe para onde vou.' }
    ], () => this.finishSecondStage());
  }

  finishSecondStage() {
    this.stageFinished = true;
    const done = Object.values(this.actions).filter(Boolean).length;
    const summary = done === 3
      ? 'Três pequenos gestos ficaram pelo caminho.\nVênus recebeu o que quis, no próprio tempo.'
      : 'Vênus atravessou a floresta por conta própria.\nSol acompanhou sem exigir que ela parasse.';
    const modal = this.add.container(0, 0).setDepth(35);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.8);
    const frame = panel(this, 39, 39, 402, 192, 0.98);
    const glow = this.add.circle(240, 82, 21, 0xffd783, 0.2);
    const crystal = this.add.rectangle(240, 80, 12, 25, 0xffd783).setAngle(45);
    const title = this.add.text(240, 113, 'O SEGUNDO FRAGMENTO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '13px', color: '#ffe0a0' }).setOrigin(0.5);
    const body = this.add.text(240, 145, `${summary}\n\nA jornada ainda tem três caminhos pela frente.`, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#f7e9d1', align: 'center', lineSpacing: 4 }).setOrigin(0.5);
    const replay = this.add.text(112, 205, 'REPETIR FASE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const next = this.add.text(240, 205, 'PRÓXIMA FASE ▶', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0bd', backgroundColor: '#80575a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const menu = this.add.text(368, 205, 'MENU', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, glow, crystal, title, body, replay, next, menu]);
    replay.on('pointerdown', () => this.scene.restart());
    next.on('pointerdown', () => navigateToScene('ThirdStageScene', undefined, this));
    menu.on('pointerdown', () => returnToMainMenu(this));
  }

  showDialogue(lines, onComplete = () => {}) {
    if (this.dialogueOpen) return;
    this.dialogueOpen = true;
    let index = 0;
    const modal = this.add.container(0, 0).setDepth(30);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.58).setInteractive();
    const frame = panel(this, 20, 174, 440, 82, 0.98);
    const speaker = this.add.text(32, 183, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#ffcf78' });
    const body = this.add.text(32, 201, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#fff0d7', wordWrap: { width: 390 }, lineSpacing: 2 });
    const action = this.add.text(443, 243, 'SEGUIR ▶', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe6a8' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, speaker, body, action]);
    const render = () => {
      speaker.setText(lines[index].speaker);
      body.setText(lines[index].text);
      action.setText(index === lines.length - 1 ? 'CONCLUIR ▶' : 'CONTINUAR ▶');
    };
    let closed = false;
    const finish = () => {
      if (closed) return;
      closed = true;
      this.input.keyboard.off('keydown-SPACE', keyboardNext);
      this.input.keyboard.off('keydown-ENTER', keyboardNext);
      modal.destroy(true);
      this.dialogueOpen = false;
      onComplete();
    };
    const next = () => {
      if (closed) return;
      if (index < lines.length - 1) { index += 1; render(); }
      else finish();
    };
    const keyboardNext = () => next();
    action.on('pointerdown', (pointer, localX, localY, event) => { event?.stopPropagation?.(); next(); });
    shade.on('pointerdown', next);
    this.input.keyboard.on('keydown-SPACE', keyboardNext);
    this.input.keyboard.on('keydown-ENTER', keyboardNext);
    render();
  }

  drawEntities() {
    this.entities.clear();
    this.effects.clear();

    // Sussurros como silhuetas atmosféricas: não perseguem nem ferem ninguém.
    this.whispers.forEach((whisper, i) => {
      if (whisper.quiet) return;
      const x = whisper.x, y = whisper.y;
      this.entities.fillStyle(0x090f1c, 0.3); this.entities.fillEllipse(x, y + 11, 32, 8);
      this.entities.fillStyle(0x17232d, 0.72); this.entities.fillEllipse(x, y, 18, 23);
      rect(this.entities, x - 9, y - 8, 4, 7, 0x28313b, 0.8);
      rect(this.entities, x + 5, y - 10, 4, 8, 0x28313b, 0.8);
      rect(this.entities, x - 4, y - 3, 2, 2, 0xa58a9e, 0.65);
      rect(this.entities, x + 3, y - 3, 2, 2, 0xa58a9e, 0.65);
      this.effects.fillStyle(0xa68aa3, 0.12); this.effects.fillCircle(x, y - 12, 19 + Math.sin(this.elapsed * 2 + i) * 2);
    });

    // Madeira caída na trilha: contorno pulsante, brilho e seta deixam claro
    // que este é o primeiro ponto interativo da fase.
    if (!this.actions.branch) {
      const pulse = 0.55 + (Math.sin(this.elapsed * 4.5) + 1) * 0.16;
      this.effects.fillStyle(0xffd47b, 0.15 * pulse); this.effects.fillCircle(140, 179, 27 + Math.sin(this.elapsed * 3) * 2);
      line(this.entities, 117, 179, 160, 187, 0x65412f, 6, 0.98);
      line(this.entities, 119, 176, 158, 183, 0xb47b4b, 3, 0.98);
      line(this.entities, 127, 178, 133, 168, 0x9c7150, 2, 0.98);
      line(this.entities, 146, 183, 154, 173, 0x9c7150, 2, 0.98);
      rect(this.entities, 127, 174, 8, 2, 0xd7ad75, 0.9);
      rect(this.entities, 145, 181, 7, 2, 0xd7ad75, 0.9);
      // Halo e faíscas em volta da madeira.
      this.effects.lineStyle(1, 0xffe7a3, 0.82 * pulse);
      this.effects.strokeRoundedRect(108, 164, 59, 31, 5);
      rect(this.effects, 136, 158, 3, 5, 0xffe6a1, pulse);
      rect(this.effects, 128, 160, 2, 2, 0xffe6a1, pulse);
    } else {
      rect(this.entities, 119, 186, 22, 2, 0xa1b28c, 0.65);
      rect(this.effects, 136, 178, 3, 3, 0xe1d9a5, 0.75);
    }

    // Folhas largas antes da ação: uma pilha brilhante e visível. Depois, uma
    // cobertura contínua atravessa TODO o restante da trilha até o jardim.
    if (!this.actions.shelter) {
      const pulse = 0.58 + (Math.sin(this.elapsed * 3.7) + 1) * 0.16;
      this.effects.fillStyle(0xc5e59a, 0.18 * pulse); this.effects.fillCircle(316, 177, 28 + Math.sin(this.elapsed * 2.8) * 2);
      rect(this.entities, 292, 181, 48, 4, 0x52745c);
      rect(this.entities, 297, 174, 12, 6, 0x719b6c);
      rect(this.entities, 310, 169, 13, 7, 0x4f8067);
      rect(this.entities, 324, 174, 12, 6, 0x6b9363);
      rect(this.entities, 306, 165, 7, 4, 0x9bbd7a);
      this.effects.lineStyle(1, 0xd7f0a5, 0.72 * pulse);
      this.effects.strokeRoundedRect(286, 160, 60, 29, 6);
      rect(this.effects, 313, 153, 3, 5, 0xe4f0b0, pulse);
    } else {
      // Estrutura de suporte ao longo da trilha.
      line(this.entities, 220, 128, 220, 177, 0x79563d, 4, 0.98);
      line(this.entities, 438, 128, 438, 177, 0x79563d, 4, 0.98);
      line(this.entities, 220, 132, 438, 132, 0x70513b, 4, 0.98);
      line(this.entities, 220, 130, 438, 130, 0xb48a5b, 1, 0.95);
      // Copa contínua de folhas, cobrindo praticamente todo o trecho restante.
      this.entities.fillStyle(0x294f3b, 0.96); this.entities.fillEllipse(329, 124, 222, 28);
      this.entities.fillStyle(0x3f7651, 0.98); this.entities.fillEllipse(327, 119, 204, 19);
      this.entities.fillStyle(0x65935f, 0.96); this.entities.fillEllipse(330, 115, 174, 12);
      for (let i = 0; i < 12; i++) {
        const lx = 225 + i * 18;
        const ly = 119 + (i % 3) * 3;
        this.entities.fillStyle(i % 2 ? 0x82a968 : 0x527f55, 0.98);
        this.entities.fillEllipse(lx, ly, 22, 10);
        rect(this.entities, lx - 4, ly - 2, 7, 2, 0xb0c37c, 0.7);
      }
      // Pequenos recortes de luz quente dão a sensação de abrigo acolhedor.
      this.effects.fillStyle(0xffe6a0, 0.10); this.effects.fillEllipse(328, 135, 204, 10);
    }

    // Tronco com o presente. Ao ser aberto, os docinhos e o bilhete ganham brilho.
    rect(this.entities, 350, 179, 34, 8, 0x76523e);
    rect(this.entities, 354, 175, 25, 4, 0x9b7151);
    if (this.actions.gift) {
      this.drawFlower(this.entities, 359, 171, 0xf0dce9, true);
      rect(this.entities, 370, 169, 6, 5, 0xc46d72);
      rect(this.entities, 378, 171, 7, 4, 0xe9d9b8);
      line(this.entities, 379, 169, 383, 167, 0xb59a72, 1);
      this.effects.fillStyle(0xffd99c, 0.16); this.effects.fillCircle(371, 164, 15 + Math.sin(this.elapsed * 3) * 2);
    }

    // Os prompts acompanham o estado e apontam para o objeto certo.
    if (this.pathPrompts) {
      this.pathPrompts.branch.setVisible(!this.actions.branch && this.branchNoticed);
      this.pathPrompts.shelter.setVisible(!this.actions.shelter && this.shelterNoticed);
      this.pathPrompts.gift.setVisible(!this.actions.gift && this.giftNoticed);
      const p = 0.78 + Math.sin(this.elapsed * 4) * 0.16;
      if (!this.actions.branch) this.pathPrompts.branch.setAlpha(p);
      if (!this.actions.shelter) this.pathPrompts.shelter.setAlpha(p);
      if (!this.actions.gift) this.pathPrompts.gift.setAlpha(p);
    }

    // Flores do jardim acendem quando Vênus alcança o fim da trilha.
    const gardenBright = this.venusX > 390 || this.finalSequenceStarted;
    this.drawFlower(this.entities, 430, 177, 0xc18aa9, gardenBright);
    this.drawFlower(this.entities, 448, 184, 0x7e9cc2, gardenBright);
    this.drawFlower(this.entities, 414, 189, 0xd7a35d, gardenBright);
    this.drawFlower(this.entities, 462, 171, 0xd6a6bd, gardenBright);

    // Sol acompanha Vênus. Sua luz diminui com a energia que ele oferece pelo caminho.
    const sunBob = this.player.moving ? Math.sin(this.player.walkTime) * 1.4 : Math.sin(this.elapsed * 1.5) * 0.5;
    syncSolSprite(this, Math.round(this.player.x - 13), Math.round(this.player.y - 36 + sunBob), 1, this.player.brightness, this.player.moving, this.player.walkTime, false, false, this.player.backFacing, this.player.facing);
    syncVenusSprite(this, Math.round(this.venusX - 12), this.venusY + Math.sin(this.elapsed * 1.2) * 0.6, 1.02, !this.venusChanged, false, 0, false);

    // A chuva fica na frente dos personagens, em pixels discretos.
    this.rain.forEach((drop, i) => {
      const sheltered = this.actions.shelter && drop.x >= 214 && drop.x <= 445 && drop.y >= 118 && drop.y <= 180;
      if (sheltered) return;
      rect(this.effects, drop.x, drop.y, 1, drop.length, i % 4 === 0 ? 0xa6c7bb : 0x739a96, 0.6);
    });
    if (this.actions.shelter) {
      for (let i = 0; i < 5; i++) {
        const edgeX = i % 2 ? 220 : 438;
        rect(this.effects, edgeX + (i % 3), 145 + ((this.elapsed * 10 + i * 7) % 24), 1, 3, 0x8db8b0, 0.28);
      }
    }
  }

  showToast(message) {
    if (this.toast?.active) this.toast.destroy();
    const toast = this.add.text(240, 53, message, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d7', backgroundColor: '#1b302e',
      padding: { x: 7, y: 5 }, align: 'center', wordWrap: { width: 340 }
    }).setOrigin(0.5).setDepth(15);
    this.toast = toast;
    this.time.delayedCall(2700, () => {
      if (toast.active) toast.destroy();
      if (this.toast === toast) this.toast = null;
    });
  }
}


/*
 * FASE 3 — SE ENCONTRANDO
 * Um campo amplo e quase vazio. O desafio não é derrotar inimigos:
 * é observar os sinais de Vênus, perguntar antes de agir e respeitar o ritmo dela.
 */
class ThirdStageScene extends Phaser.Scene {
  constructor() { super('ThirdStageScene'); }

  preload() { preloadBackground(this, 'bg-desert'); }

  create() {
    this.player = { x: 48, y: 193, speed: 70, facing: 1, backFacing: false, brightness: 0.43, moving: false, walkTime: 0 };
    this.venusX = 108;
    this.venusY = 181;
    this.venusTargetX = 108;
    this.venusSpeed = 21;
    this.dialogueOpen = false;
    this.choiceOpen = false;
    this.stageFinished = false;
    this.finalSequenceStarted = false;
    this.elapsed = 0;
    this.touch = { left: false, right: false, up: false, down: false };
    this.momentIndex = 0;
    this.hobbies = { flowers: false, stars: false, tea: false, pottery: false, littleVenus: false };
    this.mistakes = 0;
    this.finalReady = false;
    this.faceRevealed = false;
    this.toast = null;

    this.moments = [
      {
        id: 'space', x: 108, mood: 'CLOSED', cue: 'Vênus fecha a expressão e dá alguns passos para longe.',
        prompt: 'A expressão dela se fecha. O que Sol faz agora?',
        options: ['Dar espaço e esperar, sem insistir.', 'Seguir de perto e exigir uma conversa.'], correct: 0,
        response: [
          { speaker: 'NARRADOR', text: 'Sol percebe o sinal. Em vez de diminuir a distância à força, ele recua e deixa Vênus respirar.' },
          { speaker: 'VÊNUS', text: 'Obrigada por não transformar meu silêncio em uma cobrança.' },
          { speaker: 'NARRADOR', text: 'Depois de um tempo, Vênus nota uma pequena semente no chão. Ela decide guardá-la para cuidar de uma flor quando sentir vontade.' }
        ], hobby: 'flowers', hobbyName: 'CUIDAR DE FLORES', reward: 'Uma semente para cultivar quando chegar a hora.'
      },
      {
        id: 'silence', x: 202, mood: 'DISTANT', cue: 'Vênus observa o horizonte e parece distante, sem procurar conversa.',
        prompt: 'Ela olha para longe e não diz nada. Como Sol acompanha esse momento?',
        options: ['Sentar por perto, em silêncio, sem exigir resposta.', 'Preencher o silêncio com conselhos e perguntas.'], correct: 0,
        response: [
          { speaker: 'NARRADOR', text: 'Sol se senta a uma pequena distância. Não tenta preencher o silêncio: apenas compartilha o horizonte.' },
          { speaker: 'VÊNUS', text: 'Às vezes é bom não precisar explicar nada.' },
          { speaker: 'NARRADOR', text: 'Uma estrela aparece no céu e começa a contar uma história antiga. Vênus acompanha cada ponto luminoso.' }
        ], hobby: 'stars', hobbyName: 'HISTÓRIAS DAS ESTRELAS', reward: 'Uma história que as estrelas guardavam para contar.'
      },
      {
        id: 'support', x: 296, mood: 'SAD', cue: 'Vênus abaixa os ombros. O caminho parece mais pesado.',
        prompt: 'Vênus parece triste e cansada. O que Sol pode oferecer?',
        options: ['Perguntar se ela quer apoio ou um momento de descanso.', 'Dizer que ela precisa reagir e continuar logo.'], correct: 0,
        response: [
          { speaker: 'SOL', text: 'Você quer que eu fique aqui, caminhe com você ou ajude de alguma forma?' },
          { speaker: 'VÊNUS', text: 'Podemos descansar um pouco? Acho que uma bebida quentinha faria bem.' },
          { speaker: 'NARRADOR', text: 'Sol prepara uma bebida e espera Vênus escolher quando quer retomar a caminhada.' }
        ], hobby: 'tea', hobbyName: 'APRECIAR UMA BEBIDA', reward: 'Uma pausa tranquila, escolhida por Vênus.'
      },
      {
        id: 'joy', x: 390, mood: 'HAPPY', cue: 'Ao encontrar um pedaço de argila, Vênus deixa escapar um sorriso.',
        prompt: 'Vênus demonstra alegria ao encontrar a argila. Qual é o próximo passo?',
        options: ['Perguntar se ela quer experimentar fazer cerâmica.', 'Decidir por ela e começar a atividade sem perguntar.'], correct: 0,
        response: [
          { speaker: 'SOL', text: 'Você parece feliz com isso. Quer tentar fazer alguma coisa com a argila?' },
          { speaker: 'VÊNUS', text: 'Quero! Faz tempo que não modelo uma peça.' },
          { speaker: 'NARRADOR', text: 'Vênus escolhe a forma, prepara a argila e cria uma pequena peça com as próprias mãos.' }
        ], hobby: 'pottery', hobbyName: 'CERÂMICA', reward: 'Uma pequena peça feita por Vênus, do jeito que ela escolheu.'
      }
    ];

    placeBackground(this, 'bg-desert');
    this.backgroundGraphics = this.add.graphics();
    this.props = this.add.graphics();
    this.entities = this.add.graphics();
    this.effects = this.add.graphics();
    createHeroSpriteObjects(this);
    this.drawDesertBackground();
    this.drawHUD();
    this.drawEntities();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E');
    this.input.keyboard.on('keydown-E', () => this.interact());
    this.input.keyboard.on('keydown-SPACE', () => this.interact());
    this.createTouchControls();
    addSceneMenuButton(this);

    this.showDialogue([
      { speaker: 'NARRADOR', text: 'O deserto recebe os dois com um vento mais forte. A capa do fragmento se agita; o capuz, já gasto por tantas jornadas, começa a se soltar.' },
      { speaker: 'NARRADOR', text: 'Uma rajada atravessa o campo e leva o capuz para longe. Pela primeira vez, Vênus vê o rosto de quem a acompanha desde o começo.' },
      { speaker: 'VÊNUS', text: 'Então era você... Eu queria saber quem estava caminhando ao meu lado.' },
      { speaker: 'SOL', text: 'Eu não queria apressar esse momento. Quero que você me conheça no seu tempo.' }
    ], () => {
      this.faceRevealed = true;
      this.showDialogue([
        { speaker: 'NARRADOR', text: 'Depois da floresta, Sol e Vênus chegam a um campo vasto. Não há areia, árvores ou construções: apenas chão firme e um horizonte que parece não terminar.' },
        { speaker: 'VÊNUS', text: 'Às vezes eu olho para tudo isso e não sei bem o que estou procurando.' },
        { speaker: 'NARRADOR', text: 'Vênus não perdeu sua força. Mas há momentos em que até as coisas que ela gostava parecem distantes.' },
        { speaker: 'SOL', text: 'Eu quero entender. Não preciso decidir por você. Posso aprender a perceber e perguntar.' },
        { speaker: 'NARRADOR', text: 'Ao longo do caminho, Vênus dará pequenos sinais. Observe-os e escolha como acompanhá-la. Cada situação tem sua própria resposta; não existe uma regra para todos os momentos.' }
      ], () => this.showToast('Acompanhe Vênus. Aproxime-se e pressione E / AÇÃO para conversar.'));
    });
  }

  drawDesertBackground() {
    const g = this.backgroundGraphics;
    g.clear();
    placeBackground(this, 'bg-desert');
    return;
    // Céu apagado em faixas largas; o cenário é deliberadamente sem areia.
    const bands = [0x17172c, 0x25233b, 0x373149, 0x514258, 0x665064];
    bands.forEach((color, i) => rect(g, 0, i * 31, GAME_WIDTH, 32, color));
    // Um horizonte amplo, quase sem referências visuais.
    g.fillStyle(0x8e6878, 0.13); g.fillCircle(382, 119, 43);
    rect(g, 0, 148, GAME_WIDTH, 8, 0x3a314b);
    rect(g, 0, 156, GAME_WIDTH, 114, 0x302c42);
    rect(g, 0, 156, GAME_WIDTH, 2, 0x897087, 0.55);
    // Fendas e placas de pedra esparsas, sem textura de dunas.
    for (let i = 0; i < 16; i++) {
      const x = (i * 61 + 17) % GAME_WIDTH;
      const y = 190 + ((i * 37) % 67);
      line(g, x, y, x + 5 + (i % 3) * 3, y - 2, 0x827086, 1, 0.22);
      if (i % 4 === 0) rect(g, x + 13, y + 7, 7, 2, 0x72647a, 0.2);
    }
    // Monólitos distantes: pequenas marcas de escala num campo quase vazio.
    rect(g, 34, 126, 5, 28, 0x28243c, 0.8);
    rect(g, 31, 121, 11, 5, 0x50435d, 0.75);
    rect(g, 438, 132, 7, 23, 0x28243c, 0.8);
    rect(g, 435, 127, 13, 5, 0x50435d, 0.75);
    drawStars(g, 319, true);
    // Pequenos pontos no céu, como histórias ainda não contadas.
    [[72,55],[155,83],[257,46],[339,70],[421,42]].forEach(([x,y],i) => {
      rect(g, x, y, 2, 2, i % 2 ? 0xd5a8c9 : 0xf0d9a7, 0.68);
    });
  }

  drawHUD() {
    panel(this, 8, 8, 150, 31, 0.9).setDepth(5);
    this.add.text(16, 13, 'SOL · APRENDENDO A OUVIR', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#ffe2a0' }).setDepth(6);
    this.lightText = this.add.text(16, 25, 'LUZ  ● ●', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    panel(this, 334, 8, 138, 31, 0.9).setDepth(5);
    this.add.text(342, 13, 'SE ENCONTRANDO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe2a0' }).setDepth(6);
    this.progressText = this.add.text(342, 25, 'Hobbies: 0 / 5', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    this.hintText = this.add.text(240, 250, 'WASD / SETAS: mover   E / ESPAÇO: interagir', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#e4dbe5', backgroundColor: '#3d3038', padding: { x: 5, y: 3 }
    }).setOrigin(0.5).setDepth(6);
  }

  createTouchControls() {
    if (!isTouchDevice()) return;
    this.touchControls = [];
    const addButton = (label, x, y, key, repeat = true) => {
      const bg = this.add.graphics().setDepth(10);
      const draw = (down) => {
        bg.clear();
        bg.fillStyle(down ? 0x806b91 : 0x241f35, down ? 0.92 : 0.76);
        bg.fillRoundedRect(x - 15, y - 12, 30, 24, 4);
        bg.lineStyle(1, 0xd9c18c, 0.85); bg.strokeRoundedRect(x - 15, y - 12, 30, 24, 4);
      };
      draw(false);
      this.add.text(x, y, label, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '11px', color: '#fff0d0' }).setOrigin(0.5).setDepth(11);
      const hit = this.add.rectangle(x, y, 40, 36, 0xffffff, 0.001).setDepth(12).setInteractive();
      hit.on('pointerdown', () => { draw(true); if (repeat) this.touch[key] = true; else this.interact(); });
      const release = () => { draw(false); if (repeat) this.touch[key] = false; };
      hit.on('pointerup', release);
      hit.on('pointerupoutside', release);
      this.touchControls.push({ key, repeat, release });
    };
    addButton('◀', 34, 229, 'left');
    addButton('▶', 70, 229, 'right');
    addButton('▲', 52, 202, 'up');
    addButton('▼', 52, 245, 'down');
    addButton('AÇÃO', 414, 238, 'action', false);
  }

  update(time, delta) {
    if (this.stageFinished || this.dialogueOpen || this.choiceOpen) return;
    const dt = Math.min(delta / 1000, 0.04);
    this.elapsed += dt;
    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touch.right;
    const up = this.cursors.up.isDown || this.keys.W.isDown || this.touch.up;
    const down = this.cursors.down.isDown || this.keys.S.isDown || this.touch.down;
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    this.player.moving = dx !== 0 || dy !== 0;
    if (Math.abs(dy) > Math.abs(dx)) this.player.backFacing = dy < 0;
    else if (dx !== 0) this.player.backFacing = false;
    if (dx !== 0) this.player.facing = Math.sign(dx);
    if (this.player.moving) this.player.walkTime += dt * 10;
    this.player.x = Phaser.Math.Clamp(this.player.x + dx * this.player.speed * dt, 18, 458);
    this.player.y = Phaser.Math.Clamp(this.player.y + dy * this.player.speed * dt, 162, 226);
    if (Math.abs(this.venusX - this.venusTargetX) > 0.5) {
      this.venusX = Math.min(this.venusTargetX, this.venusX + this.venusSpeed * dt);
    }
    this.drawEntities();
    this.updateProgress();
  }

  updateProgress() {
    const count = Object.values(this.hobbies).filter(Boolean).length;
    this.progressText.setText(`Hobbies: ${count} / 5`);
    const light = Math.max(0.27, this.player.brightness);
    this.lightText.setText(`LUZ  ${'● '.repeat(Math.max(1, Math.round(light * 5))).trim()}`);
  }

  interact() {
    if (this.stageFinished || this.dialogueOpen || this.choiceOpen || this.finalSequenceStarted) return;
    const distance = Math.hypot(this.player.x - this.venusX, this.player.y - this.venusY);
    if (distance > 88) {
      this.showToast('Aproxime-se de Vênus quando ela fizer uma pausa.');
      return;
    }
    if (this.momentIndex < this.moments.length) {
      const moment = this.moments[this.momentIndex];
      if (Math.abs(this.venusX - moment.x) > 8) {
        this.showToast('Vênus ainda está caminhando. Acompanhe-a até a próxima pausa.');
        return;
      }
      this.openMomentChoice(moment);
    } else if (this.finalReady && this.venusX >= 428) {
      this.beginMemorySequence();
    } else {
      this.showToast('Vênus continua caminhando. Acompanhe-a com calma.');
    }
  }

  openMomentChoice(moment) {
    if (this.choiceOpen || this.dialogueOpen) return;
    this.choiceOpen = true;
    const modal = this.add.container(0, 0).setDepth(40);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x070712, 0.72).setInteractive();
    const frame = panel(this, 26, 142, 428, 116, 0.99);
    const eyebrow = this.add.text(240, 153, `SINAL DE VÊNUS · ${moment.mood}`, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#e5b9d3'
    }).setOrigin(0.5);
    const prompt = this.add.text(240, 177, moment.prompt, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d7', align: 'center',
      wordWrap: { width: 390 }, lineSpacing: 2
    }).setOrigin(0.5);
    const buttonObjects = [];
    moment.options.forEach((label, index) => {
      const x = index === 0 ? 132 : 348;
      const bg = this.add.graphics();
      rect(bg, x - 98, 214, 196, 32, index === 0 ? 0x354238 : 0x392a43, 0.98);
      line(bg, x - 98, 214, x + 98, 214, index === 0 ? 0xc9d9a1 : 0xc29bc8, 1, 0.9);
      const text = this.add.text(x, 230, `${index + 1}. ${label}`, {
        fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#fff0d7', align: 'center',
        wordWrap: { width: 178 }, lineSpacing: 1
      }).setOrigin(0.5);
      const hit = this.add.rectangle(x, 230, 196, 38, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (pointer, localX, localY, event) => {
        event?.stopPropagation?.();
        this.chooseMomentOption(index, moment, modal);
      });
      buttonObjects.push(bg, text, hit);
    });
    modal.add([shade, frame, eyebrow, prompt, ...buttonObjects]);
    this.momentModal = modal;
    const one = () => this.chooseMomentOption(0, moment, modal);
    const two = () => this.chooseMomentOption(1, moment, modal);
    this.input.keyboard.on('keydown-ONE', one);
    this.input.keyboard.on('keydown-TWO', two);
    this.choiceKeyHandlers = { one, two };
  }

  chooseMomentOption(index, moment, modal) {
    if (!this.choiceOpen || !modal?.active) return;
    this.input.keyboard.off('keydown-ONE', this.choiceKeyHandlers?.one);
    this.input.keyboard.off('keydown-TWO', this.choiceKeyHandlers?.two);
    this.choiceKeyHandlers = null;
    modal.destroy(true);
    this.momentModal = null;
    this.choiceOpen = false;

    if (index === moment.correct) {
      this.hobbies[moment.hobby] = true;
      this.player.brightness = Math.max(0.27, this.player.brightness - 0.025);
      this.showDialogue([
        ...moment.response,
        { speaker: 'NARRADOR', text: `Lembrança reencontrada: ${moment.hobbyName}. ${moment.reward}` }
      ], () => this.advanceAfterMoment());
    } else {
      this.mistakes += 1;
      this.player.brightness = Math.max(0.27, this.player.brightness - 0.018);
      this.showDialogue([
        { speaker: 'NARRADOR', text: 'Sol tenta ajudar, mas percebe que se adiantou ao que Vênus precisava naquele momento.' },
        { speaker: 'VÊNUS', text: 'Eu sei que você quer fazer o bem. Mas preciso que me escute e respeite meu tempo.' },
        { speaker: 'SOL', text: 'Você tem razão. Vou recuar e tentar compreender melhor, sem transformar isso em uma cobrança.' },
        { speaker: 'NARRADOR', text: 'O objeto ligado àquele hobby perde um pouco do brilho. Nada foi perdido para sempre: Sol pode aprender com o momento e tentar novamente.' }
      ], () => this.showToast('Quando estiver pronto, aproxime-se e tente outra resposta.'));
    }
  }

  closeMomentChoice() {
    if (!this.choiceOpen) return;
    this.input.keyboard.off('keydown-ONE', this.choiceKeyHandlers?.one);
    this.input.keyboard.off('keydown-TWO', this.choiceKeyHandlers?.two);
    this.choiceKeyHandlers = null;
    if (this.momentModal?.active) this.momentModal.destroy(true);
    this.momentModal = null;
    this.choiceOpen = false;
  }

  advanceAfterMoment() {
    this.momentIndex += 1;
    if (this.momentIndex < this.moments.length) {
      this.venusTargetX = this.moments[this.momentIndex].x;
      this.showToast('Vênus continua por conta própria. Acompanhe-a até a próxima pausa.');
    } else {
      this.finalReady = true;
      this.venusTargetX = 430;
      this.showToast('O campo já não parece tão vazio. Acompanhe Vênus até a última lembrança.');
    }
  }

  beginMemorySequence() {
    if (this.finalSequenceStarted) return;
    this.finalSequenceStarted = true;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'O campo continua amplo, mas agora guarda pequenos sinais daquilo que Vênus gosta: uma semente, uma história, uma pausa, uma peça de cerâmica.' },
      { speaker: 'VÊNUS', text: 'Eu tinha esquecido quanto gostava dessas coisas. Não preciso fazer tudo agora. Só queria lembrar que elas ainda fazem parte de mim.' },
      { speaker: 'SOL', text: 'Eu quase tentei escolher por você. Estou aprendendo que entender alguém também é perguntar, escutar e aceitar a resposta.' },
      { speaker: 'NARRADOR', text: 'Vênus olha para o céu. As estrelas formam uma pequena órbita, e nela aparece a lembrança de uma Vênus menor, orgulhosa de tudo que descobria.' },
      { speaker: 'VÊNUS', text: 'Eu me lembro dela. Eu gostava de mostrar meus hobbies para o mundo. Tenho orgulho daquela pequena Vênus.' }
    ], () => this.showLittleVenusMemory());
  }

  showLittleVenusMemory() {
    this.hobbies.littleVenus = true;
    this.cameras.main.flash(500, 222, 190, 220, false);
    const modal = this.add.container(0, 0).setDepth(34);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x090817, 0.78);
    const frame = panel(this, 104, 42, 272, 186, 0.98);
    const title = this.add.text(240, 61, 'A PEQUENA VÊNUS', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '12px', color: '#ffe0a0' }).setOrigin(0.5);
    const orbit = this.add.graphics();
    orbit.lineStyle(1, 0xd3a6d2, 0.8); orbit.strokeEllipse(240, 132, 118, 52);
    orbit.fillStyle(0xffd5a2, 0.24); orbit.fillCircle(240, 132, 34);
    drawVenusHero(orbit, 222, 103, 0.72, false);
    const note = this.add.text(240, 176, 'Curiosa, criativa e orgulhosa\ndas coisas que ama.', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#f7e9d1', align: 'center', lineSpacing: 4
    }).setOrigin(0.5);
    const continueText = this.add.text(240, 211, 'CONTINUAR ▶', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe6a8' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, orbit, title, note, continueText]);
    continueText.on('pointerdown', () => { modal.destroy(true); this.finishThirdStage(); });
    this.input.keyboard.once('keydown-SPACE', () => { if (modal.active) { modal.destroy(true); this.finishThirdStage(); } });
    this.input.keyboard.once('keydown-ENTER', () => { if (modal.active) { modal.destroy(true); this.finishThirdStage(); } });
  }

  finishThirdStage() {
    if (this.stageFinished) return;
    this.stageFinished = true;
    const modal = this.add.container(0, 0).setDepth(40);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.8);
    const frame = panel(this, 42, 43, 396, 184, 0.98);
    const glow = this.add.circle(240, 82, 20, 0xffd783, 0.2);
    const crystal = this.add.rectangle(240, 80, 11, 23, 0xffd783).setAngle(45);
    const title = this.add.text(240, 115, 'O TERCEIRO FRAGMENTO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '13px', color: '#ffe0a0' }).setOrigin(0.5);
    const body = this.add.text(240, 148, 'Vênus reencontrou pequenas partes de si mesma.\nA jornada continua sendo dela — agora, com\nmais espaço para aquilo que lhe faz bem.\n\nDois caminhos ainda aguardam no universo.', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#f7e9d1', align: 'center', lineSpacing: 4
    }).setOrigin(0.5);
    const replay = this.add.text(147, 205, 'REPETIR FASE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const chapters = this.add.text(333, 205, 'CAPÍTULOS', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0bd', backgroundColor: '#80575a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, glow, crystal, title, body, replay, chapters]);
    replay.on('pointerdown', () => this.scene.restart());
    chapters.on('pointerdown', () => navigateToScene('ChapterSelectScene', undefined, this));
  }

  showDialogue(lines, onComplete = () => {}) {
    if (this.dialogueOpen) return;
    this.dialogueOpen = true;
    let index = 0;
    const modal = this.add.container(0, 0).setDepth(30);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.58).setInteractive();
    const frame = panel(this, 20, 174, 440, 82, 0.98);
    const speaker = this.add.text(32, 183, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#ffcf78' });
    const body = this.add.text(32, 201, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#fff0d7', wordWrap: { width: 390 }, lineSpacing: 2 });
    const action = this.add.text(443, 243, 'SEGUIR ▶', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe6a8' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, speaker, body, action]);
    const render = () => {
      speaker.setText(lines[index].speaker);
      body.setText(lines[index].text);
      action.setText(index === lines.length - 1 ? 'CONCLUIR ▶' : 'CONTINUAR ▶');
    };
    let closed = false;
    const finish = () => {
      if (closed) return;
      closed = true;
      this.input.keyboard.off('keydown-SPACE', keyboardNext);
      this.input.keyboard.off('keydown-ENTER', keyboardNext);
      modal.destroy(true);
      this.dialogueOpen = false;
      onComplete();
    };
    const next = () => {
      if (closed) return;
      if (index < lines.length - 1) { index += 1; render(); }
      else finish();
    };
    const keyboardNext = () => next();
    action.on('pointerdown', (pointer, localX, localY, event) => { event?.stopPropagation?.(); next(); });
    shade.on('pointerdown', next);
    this.input.keyboard.on('keydown-SPACE', keyboardNext);
    this.input.keyboard.on('keydown-ENTER', keyboardNext);
    render();
  }

  drawEntities() {
    this.props.clear();
    this.entities.clear();
    this.effects.clear();
    const positions = [108, 202, 296, 390];
    const hobbyKeys = ['flowers', 'stars', 'tea', 'pottery'];
    // Os pequenos objetos aparecem discretos antes de serem reconhecidos.
    // Semente / flor.
    const flowerX = positions[0];
    rect(this.props, flowerX - 4, 198, 9, 5, this.hobbies.flowers ? 0x8d694e : 0x5a4d58, 0.95);
    rect(this.props, flowerX - 1, 191, 3, 7, this.hobbies.flowers ? 0x6c9d6c : 0x6f665d, 0.95);
    if (this.hobbies.flowers) {
      rect(this.props, flowerX - 5, 185, 4, 4, 0xf0a9cb); rect(this.props, flowerX + 1, 185, 4, 4, 0xf0a9cb);
      rect(this.props, flowerX - 1, 184, 3, 3, 0xffdc9b);
    }
    // História das estrelas: pequenos pontos que se alinham.
    [[positions[1]-7,188],[positions[1]+1,181],[positions[1]+8,190]].forEach(([x,y], i) => rect(this.props, x, y, 3, 3, this.hobbies.stars ? 0xffdf9b : 0x8a7e94, 0.9));
    if (this.hobbies.stars) line(this.props, positions[1]-6,190,positions[1]+9,181,0xe8c7a0,1,0.85);
    // Caneca para a pausa escolhida por Vênus.
    rect(this.props, positions[2]-5, 188, 10, 8, this.hobbies.tea ? 0xb9829b : 0x716575);
    rect(this.props, positions[2]+5, 190, 4, 4, this.hobbies.tea ? 0xd3a8b8 : 0x716575);
    rect(this.props, positions[2]-3, 185, 6, 2, 0xe0b4a0, this.hobbies.tea ? 0.95 : 0.45);
    if (this.hobbies.tea) {
      this.effects.fillStyle(0xf3d9c2, 0.45);
      this.effects.fillCircle(positions[2], 179, 4 + Math.sin(this.elapsed * 2) * 1);
    }
    // Argila e pequena peça de cerâmica.
    rect(this.props, positions[3]-10, 196, 20, 4, this.hobbies.pottery ? 0xb67d67 : 0x75606a);
    rect(this.props, positions[3]-5, 188, 10, 8, this.hobbies.pottery ? 0xc78d70 : 0x806c73);
    if (this.hobbies.pottery) { rect(this.props, positions[3]-4, 184, 8, 4, 0xd4a187); rect(this.props, positions[3]-2, 182, 4, 2, 0xe8bea0); }

    // Marcos discretos no campo: nenhum deles impede Vênus de caminhar por conta própria.
    [[153,212],[246,219],[337,210]].forEach(([x,y],i) => {
      rect(this.props, x, y, 7, 2, i % 2 ? 0x776a80 : 0x938092, 0.3);
    });

    // Personagens e pequenas mudanças de expressão conforme o momento.
    const bob = this.player.moving ? Math.sin(this.player.walkTime) * 1.5 : Math.sin(this.elapsed * 1.5) * 0.45;
    syncSolSprite(this, Math.round(this.player.x - 13), Math.round(this.player.y - 36 + bob), 1, this.player.brightness, this.player.moving, this.player.walkTime, this.faceRevealed, false, this.player.backFacing, this.player.facing);
    syncVenusSprite(this, Math.round(this.venusX - 12), Math.round(this.venusY - 36 + Math.sin(this.elapsed * 1.1) * 0.5), 1.02, false, false, 0, false);

    const mood = this.moments[Math.min(this.momentIndex, this.moments.length - 1)]?.mood || 'HAPPY';
    const faceX = this.venusX + 18, faceY = this.venusY - 47;
    this.entities.fillStyle(0x1b172b, 0.86); this.entities.fillCircle(faceX, faceY, 8);
    this.entities.lineStyle(1, 0xf4d7c4, 0.92); this.entities.strokeCircle(faceX, faceY, 8);
    rect(this.entities, faceX - 4, faceY - 2, 2, 2, 0xffe8d3); rect(this.entities, faceX + 2, faceY - 2, 2, 2, 0xffe8d3);
    if (mood === 'HAPPY') line(this.entities, faceX - 3, faceY + 2, faceX + 3, faceY + 2, 0xffd5c2, 1);
    else if (mood === 'DISTANT') rect(this.entities, faceX - 3, faceY + 3, 6, 1, 0xffd5c2);
    else line(this.entities, faceX - 3, faceY + 4, faceX + 3, faceY + 2, 0xffd5c2, 1);

    // Órbita de lembranças, acendendo uma a uma.
    const completed = Object.values(this.hobbies).filter(Boolean).length;
    for (let i = 0; i < 5; i++) {
      const x = 194 + i * 23;
      const active = i < completed;
      this.effects.fillStyle(active ? 0xffd58b : 0x998ca5, active ? 0.72 : 0.2);
      this.effects.fillCircle(x, 56 + Math.sin(this.elapsed * 1.5 + i) * 2, active ? 3 : 2);
    }
  }

  showToast(message) {
    if (this.toast?.active) this.toast.destroy();
    const toast = this.add.text(240, 57, message, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d7', backgroundColor: '#3b2d37',
      padding: { x: 7, y: 5 }, align: 'center', wordWrap: { width: 350 }
    }).setOrigin(0.5).setDepth(16);
    this.toast = toast;
    this.time.delayedCall(2600, () => {
      if (toast.active) toast.destroy();
      if (this.toast === toast) this.toast = null;
    });
  }
}


/*
 * FASE 4 — CONFIAR?
 * Espaço profundo. Vênus escolhe caminhar à própria distância; Sol aprende
 * a permanecer presente sem transformar cuidado em controle ou cobrança.
 */
class FourthStageScene extends Phaser.Scene {
  constructor() { super('FourthStageScene'); }

  preload() { preloadBackground(this, 'bg-space'); }

  create() {
    this.player = { x: 58, y: 194, speed: 78, facing: 1, backFacing: false, brightness: 0.29, moving: false, walkTime: 0 };
    this.venusX = 172;
    this.venusY = 181;
    this.venusTargetX = 172;
    this.venusSpeed = 18;
    this.dialogueOpen = false;
    this.stageFinished = false;
    this.bossActive = false;
    this.bossDefeated = false;
    this.elapsed = 0;
    this.touch = { left: false, right: false, up: false, down: false };
    this.toast = null;
    this.activatedNodes = [false, false, false];
    this.nodes = [
      { x: 126, y: 126, title: 'ECO DA PRESSA', color: 0x9e8cc2 },
      { x: 250, y: 96, title: 'ECO DO EXCESSO', color: 0x8da8c9 },
      { x: 372, y: 130, title: 'ECO DO MEDO', color: 0xb28bb5 }
    ];
    this.bullets = [];
    this.bossHp = 3;
    this.bossCycle = 0;
    this.bossAttackTimer = 1.7;
    this.attackCooldown = 0;
    this.invulnerable = 0;
    this.lives = 3;
    this.bossHitFlash = 0;

    placeBackground(this, 'bg-space');
    this.bg = this.add.graphics();
    this.world = this.add.graphics();
    this.effects = this.add.graphics();
    createHeroSpriteObjects(this);
    this.drawBackground();
    this.drawHUD();
    this.createNodeLabels();
    this.createBossHUD();
    this.drawWorld();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E');
    this.input.keyboard.on('keydown-E', () => this.interact());
    this.input.keyboard.on('keydown-SPACE', () => {
      if (!this.dialogueOpen && !this.stageFinished) this.attackOrAct();
    });
    this.createTouchControls();
    addSceneMenuButton(this);

    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Depois do deserto, o caminho se abre no espaço profundo. Vênus observa as estrelas e escolhe seguir alguns passos à frente.' },
      { speaker: 'VÊNUS', text: 'Eu preciso de um pouco de espaço. Quero continuar, mas não quero sentir que alguém está sempre esperando uma resposta minha.' },
      { speaker: 'SOL', text: 'Eu entendo. Não vou tentar encurtar a distância. Posso continuar por aqui, sem decidir por você.' },
      { speaker: 'NARRADOR', text: 'Sol aprende que estar presente não significa estar sempre perto. Ao longo da rota, ecos de suas próprias atitudes ainda precisam ser reconhecidos.' },
      { speaker: 'SOL', text: 'Eu também tenho coisas para rever. Não quero usar minhas intenções como desculpa para os efeitos das minhas escolhas.' }
    ], () => this.showToast('Explore as três constelações. Interaja com os ecos sem perseguir Vênus.'));
  }

  drawBackground() {
    const g = this.bg;
    g.clear();
    placeBackground(this, 'bg-space');
    return;
    const bands = [0x080b20, 0x10142d, 0x171a3a, 0x222044, 0x2b254b];
    bands.forEach((color, i) => rect(g, 0, i * 35, GAME_WIDTH, 36, color));
    // Nebulosas em camadas e planetas distantes.
    g.fillStyle(0x76588f, 0.12); g.fillEllipse(111, 78, 190, 74);
    g.fillStyle(0x4d6792, 0.12); g.fillEllipse(366, 104, 170, 68);
    g.fillStyle(0x17152f, 0.9); g.fillCircle(417, 56, 28);
    g.fillStyle(0x5e5a83, 0.52); g.fillCircle(408, 49, 27);
    g.fillStyle(0x201b3c, 0.9); g.fillCircle(408, 49, 20);
    g.lineStyle(3, 0xb18dbb, 0.55); g.strokeEllipse(408, 50, 68, 19);
    g.lineStyle(1, 0xf0c8a0, 0.5); g.strokeEllipse(408, 50, 77, 22);
    drawStars(g, 451, true);
    // Trilhas orbitais que sugerem distância, não uma prisão.
    g.lineStyle(1, 0x9385b9, 0.25); g.strokeEllipse(238, 145, 410, 110);
    g.lineStyle(1, 0x758fb4, 0.19); g.strokeEllipse(238, 145, 300, 70);
    rect(g, 0, 235, GAME_WIDTH, 35, 0x11152c, 0.72);
    rect(g, 0, 235, GAME_WIDTH, 2, 0x8a7da7, 0.36);
    // Pequenos destroços suspensos no caminho.
    [[58,145],[197,62],[321,55],[445,178],[291,210]].forEach(([x,y],i) => {
      rect(g, x, y, 4 + (i % 2) * 2, 2, i % 2 ? 0x7e739d : 0x8b83a9, 0.45);
      rect(g, x + 3, y - 3, 2, 2, 0xc2a7c9, 0.48);
    });
  }

  drawHUD() {
    panel(this, 8, 8, 151, 32, 0.9).setDepth(5);
    this.add.text(16, 13, 'SOL · ÓRBITA DISTANTE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#ffe2a0' }).setDepth(6);
    this.lightText = this.add.text(16, 26, 'LUZ  ●', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    panel(this, 328, 8, 144, 32, 0.9).setDepth(5);
    this.add.text(336, 13, 'CONSTELAÇÕES', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe2a0' }).setDepth(6);
    this.progressText = this.add.text(336, 26, 'Ecos: 0 / 3', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    this.hintText = this.add.text(240, 251, 'WASD / SETAS: mover   E: interagir   ESPAÇO: luz', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#e4dbe5', backgroundColor: '#362d3b', padding: { x: 5, y: 3 }
    }).setOrigin(0.5).setDepth(6);
  }

  createNodeLabels() {
    this.nodeLabels = this.nodes.map((node, index) => this.add.text(node.x, node.y + 14, `ECO ${index + 1}`, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#e1d6e9'
    }).setOrigin(0.5).setDepth(4));
  }

  createBossHUD() {
    this.bossPanel = panel(this, 330, 46, 138, 19, 0.88).setDepth(5).setVisible(false);
    this.bossTitle = this.add.text(338, 51, 'O VAZIO', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#e4d5f1'
    }).setDepth(6).setVisible(false);
    this.bossSegments = [];
    for (let i = 0; i < 3; i++) {
      this.bossSegments.push(this.add.rectangle(418 + i * 13, 55, 8, 6, 0xc8a8dd)
        .setDepth(6).setVisible(false));
    }
  }

  createTouchControls() {
    if (!isTouchDevice()) return;
    this.touchControls = [];
    const addButton = (label, x, y, key, repeat = true) => {
      const bg = this.add.graphics().setDepth(10);
      const draw = (down) => {
        bg.clear();
        bg.fillStyle(down ? 0x80749f : 0x211f3d, down ? 0.94 : 0.78);
        bg.fillRoundedRect(x - 15, y - 12, 30, 24, 4);
        bg.lineStyle(1, 0xd8c69d, 0.85); bg.strokeRoundedRect(x - 15, y - 12, 30, 24, 4);
      };
      draw(false);
      this.add.text(x, y, label, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: label === 'AÇÃO' ? '8px' : '11px', color: '#fff0d0' }).setOrigin(0.5).setDepth(11);
      const hit = this.add.rectangle(x, y, 40, 36, 0xffffff, 0.001).setDepth(12).setInteractive();
      hit.on('pointerdown', () => { draw(true); if (repeat) this.touch[key] = true; else this.attackOrAct(); });
      const release = () => { draw(false); if (repeat) this.touch[key] = false; };
      hit.on('pointerup', release);
      hit.on('pointerupoutside', release);
      this.touchControls.push({ key, repeat, release });
    };
    addButton('◀', 34, 229, 'left');
    addButton('▶', 70, 229, 'right');
    addButton('▲', 52, 202, 'up');
    addButton('▼', 52, 245, 'down');
    addButton('AÇÃO', 414, 238, 'action', false);
  }

  update(time, delta) {
    if (this.stageFinished || this.dialogueOpen) return;
    const dt = Math.min(delta / 1000, 0.04);
    this.elapsed += dt;
    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touch.right;
    const up = this.cursors.up.isDown || this.keys.W.isDown || this.touch.up;
    const down = this.cursors.down.isDown || this.keys.S.isDown || this.touch.down;
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    this.player.moving = dx !== 0 || dy !== 0;
    if (Math.abs(dy) > Math.abs(dx)) this.player.backFacing = dy < 0;
    else if (dx !== 0) this.player.backFacing = false;
    if (dx !== 0) this.player.facing = Math.sign(dx);
    if (this.player.moving) this.player.walkTime += dt * 10;
    this.player.x = Phaser.Math.Clamp(this.player.x + dx * this.player.speed * dt, 18, 458);
    this.player.y = Phaser.Math.Clamp(this.player.y + dy * this.player.speed * dt, 92, 224);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.bossHitFlash = Math.max(0, this.bossHitFlash - dt);

    if (this.venusX < this.venusTargetX) this.venusX = Math.min(this.venusTargetX, this.venusX + this.venusSpeed * dt);
    this.venusY = 180 + Math.sin(this.elapsed * 1.1) * 2;

    if (this.bossActive && !this.bossDefeated) this.updateBoss(dt);
    this.drawWorld();
    this.updateProgress();
  }

  updateProgress() {
    const count = this.activatedNodes.filter(Boolean).length;
    this.progressText.setText(this.bossActive ? `Vazio: ${this.bossHp} / 3` : `Ecos: ${count} / 3`);
    const lights = Math.max(1, Math.round(this.player.brightness * 5));
    this.lightText.setText(`LUZ  ${'● '.repeat(lights).trim()}`);
    const showBoss = this.bossActive || this.bossDefeated;
    this.bossPanel.setVisible(showBoss);
    this.bossTitle.setVisible(showBoss);
    this.bossSegments.forEach((segment, index) => {
      segment.setVisible(showBoss);
      segment.setFillStyle(index < this.bossHp ? 0xc8a8dd : 0x4d445c, 0.95);
    });
    this.nodeLabels.forEach((label, index) => label.setVisible(!this.activatedNodes[index] && !this.bossActive));
  }

  nearestNode() {
    let nearest = -1;
    let distance = Infinity;
    this.nodes.forEach((node, index) => {
      if (this.activatedNodes[index]) return;
      const d = Math.hypot(this.player.x - node.x, this.player.y - node.y);
      if (d < distance) { distance = d; nearest = index; }
    });
    return { index: nearest, distance };
  }

  interact() {
    if (this.stageFinished || this.dialogueOpen) return;
    if (this.bossActive) {
      this.showToast('A luz precisa ser lançada no momento em que o núcleo se abrir. Use ESPAÇO / AÇÃO.');
      return;
    }
    const nearest = this.nearestNode();
    if (nearest.index < 0) return;
    if (nearest.distance > 43) {
      this.showToast('Aproxime-se da constelação — não de Vênus — e pressione E.');
      return;
    }
    this.activateNode(nearest.index);
  }

  activateNode(index) {
    if (this.activatedNodes[index]) return;
    this.activatedNodes[index] = true;
    this.player.brightness = Math.max(0.19, this.player.brightness - 0.025);
    const scenes = [
      [
        { speaker: 'ECO DA PRESSA', text: 'Você queria que tudo melhorasse logo. Às vezes, tentou apressar conversas que precisavam de tempo.' },
        { speaker: 'SOL', text: 'Eu achei que demonstrar muito amor resolveria tudo. Hoje entendo que intenção não substitui escuta.' },
        { speaker: 'NARRADOR', text: 'Sol não apaga o que aconteceu. Ele reconhece o que pode aprender e deixa o primeiro ponto da constelação acender.' }
      ],
      [
        { speaker: 'ECO DO EXCESSO', text: 'Você tentou adivinhar o que ela precisava, antes de perguntar. Às vezes, cuidado também pode ocupar espaço demais.' },
        { speaker: 'SOL', text: 'Eu não quero escolher por Vênus. Posso oferecer ajuda e respeitar a resposta dela, inclusive quando for não.' },
        { speaker: 'NARRADOR', text: 'O segundo ponto se acende. Vênus segue por conta própria, com espaço para decidir o próprio ritmo.' }
      ],
      [
        { speaker: 'ECO DO MEDO', text: 'Quando bateu a insegurança, você quis garantias imediatas. Mas confiança não se exige: ela é construída e também pode precisar de pausas.' },
        { speaker: 'SOL', text: 'Eu ainda sinto medo de errar. Mas não quero transformar meu medo em cobrança para ela.' },
        { speaker: 'NARRADOR', text: 'A terceira estrela se acende. Não é uma promessa de perfeição; é um compromisso de continuar aprendendo.' }
      ]
    ];
    this.showDialogue(scenes[index], () => {
      this.venusTargetX = [202, 300, 374][index];
      this.showToast(['O primeiro eco foi reconhecido.', 'O segundo ponto da rota está iluminado.', 'A constelação está completa.'][index]);
      if (this.activatedNodes.every(Boolean)) this.beginBossSequence();
    });
  }

  beginBossSequence() {
    if (this.bossActive) return;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'As três estrelas formam uma rota segura. Vênus percebe que os ataques ao redor diminuíram, mas ainda escolhe seguir por conta própria.' },
      { speaker: 'VÊNUS', text: 'Eu ainda tenho receio. Não sei o que vai acontecer quando eu confiar de novo.' },
      { speaker: 'SOL', text: 'Eu não posso pedir que você deixe de sentir isso. Posso apenas responder com atitudes e respeitar o tempo que você precisar.' },
      { speaker: 'NARRADOR', text: 'Uma sombra cresce entre as órbitas. Ela se alimenta da ideia de que nada pode mudar.' }
    ], () => {
      this.bossActive = true;
      this.bossCycle = 0;
      this.bossAttackTimer = 1.2;
      this.showToast('O Vazio se aproxima. Desvie dos pulsos e use ESPAÇO quando o núcleo se abrir.');
    });
  }

  updateBoss(dt) {
    this.bossCycle += dt;
    this.bossAttackTimer -= dt;
    if (this.bossAttackTimer <= 0) {
      this.spawnBossBullet();
      this.bossAttackTimer = 2.25;
    }
    this.bullets = this.bullets.filter((bullet) => {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (this.invulnerable <= 0 && Math.hypot(this.player.x - bullet.x, this.player.y - bullet.y) < 12) {
        this.lives -= 1;
        this.invulnerable = 1.2;
        this.player.brightness = Math.max(0.17, this.player.brightness - 0.008);
        this.showToast(`O pulso atingiu Sol. Energia restante: ${this.lives}.`);
        if (this.lives <= 0) {
          this.lives = 3;
          this.player.x = 60;
          this.player.y = 194;
          this.bullets = [];
          this.showToast('Sol recuperou o equilíbrio. Tente outra vez — a jornada continua.');
        }
        return false;
      }
      return bullet.x > -20 && bullet.x < 500 && bullet.y > 75 && bullet.y < 260;
    });
  }

  spawnBossBullet() {
    const startX = 394, startY = 142;
    const dx = this.player.x - startX, dy = this.player.y - startY;
    const length = Math.hypot(dx, dy) || 1;
    const speed = 75;
    this.bullets.push({ x: startX, y: startY, vx: (dx / length) * speed, vy: (dy / length) * speed, pulse: this.elapsed });
  }

  attackOrAct() {
    if (this.stageFinished || this.dialogueOpen) return;
    if (!this.bossActive || this.bossDefeated) {
      this.interact();
      return;
    }
    if (this.attackCooldown > 0) return;
    const phase = this.bossCycle % 5.2;
    if (phase < 2.45 || phase > 4.25) {
      this.showToast('Aguarde: o núcleo do Vazio ainda está protegido.');
      this.attackCooldown = 0.55;
      return;
    }
    this.attackCooldown = 0.8;
    this.bossHp -= 1;
    this.bossHitFlash = 0.35;
    this.bullets = [];
    this.showToast(this.bossHp > 0 ? 'A luz alcançou o núcleo exposto!' : 'O núcleo perdeu sua forma.');
    if (this.bossHp <= 0) {
      this.bossDefeated = true;
      this.time.delayedCall(550, () => this.finishBoss());
    }
  }

  finishBoss() {
    if (this.stageFinished) return;
    this.bossActive = false;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'O Vazio perde a forma e recua para além das órbitas. Não desaparece para sempre, mas já não ocupa todo o caminho.' },
      { speaker: 'VÊNUS', text: 'Você não tentou me puxar de volta. Mesmo de longe, suas atitudes ajudaram a abrir uma passagem.' },
      { speaker: 'SOL', text: 'Eu ainda vou errar. Quero continuar aprendendo, sem transformar meu desejo de ficar em uma obrigação para você.' },
      { speaker: 'VÊNUS', text: 'Eu ainda tenho receio. Mas consigo ver que você está tentando de verdade. Quero escolher o próximo passo no meu tempo.' },
      { speaker: 'NARRADOR', text: 'No espaço, a distância não significou abandono. Vênus encontra o quarto fragmento e o recolhe com as próprias mãos.' },
      { speaker: 'NARRADOR', text: 'Bem longe dali, uma pequena marca de pata brilha por um instante. Um latido quase inaudível atravessa o silêncio. A última região ainda guarda um segredo.' }
    ], () => this.finishStage());
  }

  finishStage() {
    if (this.stageFinished) return;
    this.stageFinished = true;
    const modal = this.add.container(0, 0).setDepth(40);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.82);
    const frame = panel(this, 38, 39, 404, 194, 0.98);
    const glow = this.add.circle(240, 77, 24, 0xc6b8e7, 0.17);
    const crystal = this.add.rectangle(240, 77, 12, 25, 0xc6b8e7).setAngle(45);
    const title = this.add.text(240, 111, 'O QUARTO FRAGMENTO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '13px', color: '#e8dcff' }).setOrigin(0.5);
    const body = this.add.text(240, 145, 'Vênus escolheu seguir no próprio ritmo.\nSol aprendeu que presença também pode\nrespeitar a distância. A última região aguarda.\n\nUma pequena marca de pata brilhou ao longe.', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#f7e9d1', align: 'center', lineSpacing: 4
    }).setOrigin(0.5);
    const replay = this.add.text(112, 207, 'REPETIR FASE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const chapters = this.add.text(240, 207, 'CAPÍTULOS', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0bd', backgroundColor: '#80575a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const menu = this.add.text(368, 207, 'MENU', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 7, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, glow, crystal, title, body, replay, chapters, menu]);
    replay.on('pointerdown', () => this.scene.restart());
    chapters.on('pointerdown', () => navigateToScene('ChapterSelectScene', undefined, this));
    menu.on('pointerdown', () => returnToMainMenu(this));
  }

  drawWorld() {
    this.world.clear();
    this.effects.clear();
    // Constelações: cada ponto acende após Sol reconhecer um eco seu.
    this.nodes.forEach((node, index) => {
      const active = this.activatedNodes[index];
      const pulse = 5 + Math.sin(this.elapsed * 2 + index) * 1.2;
      this.world.fillStyle(active ? node.color : 0x8f84ac, active ? 0.21 : 0.08);
      this.world.fillCircle(node.x, node.y, active ? 17 : 12);
      this.world.fillStyle(active ? 0xffe3b0 : node.color, active ? 0.95 : 0.62);
      this.world.fillCircle(node.x, node.y, active ? 4 : 3);
      if (!active) {
        this.world.lineStyle(1, node.color, 0.56);
        this.world.strokeCircle(node.x, node.y, pulse);
      }
    });

    // Linha de rota acende entre os ecos encontrados.
    this.world.lineStyle(1, 0xa89cc8, 0.2);
    this.world.beginPath();
    this.world.moveTo(this.nodes[0].x, this.nodes[0].y);
    this.world.lineTo(this.nodes[1].x, this.nodes[1].y);
    this.world.lineTo(this.nodes[2].x, this.nodes[2].y);
    this.world.strokePath();
    this.nodes.forEach((node, index) => {
      if (this.activatedNodes[index]) {
        this.world.fillStyle(0xffdda0, 0.7); this.world.fillCircle(node.x, node.y, 2);
      }
    });

    // Vênus continua se movendo e se defendendo com o próprio cajado.
    syncVenusSprite(this, Math.round(this.venusX - 12), Math.round(this.venusY - 36 + Math.sin(this.elapsed * 1.2) * 0.5), 1.02, false, false, 0, false);
    if (this.elapsed % 7 < 1.2) {
      line(this.world, this.venusX + 10, this.venusY - 14, this.venusX + 24, this.venusY - 22, 0xc6c8e8, 2, 0.65);
      this.world.fillStyle(0xc6c8e8, 0.42); this.world.fillCircle(this.venusX + 25, this.venusY - 22, 5);
    }

    // O Vazio fica distante até que os três ecos sejam reconhecidos.
    if (this.bossActive || this.bossDefeated) {
      const bossAlpha = this.bossHitFlash > 0 ? 0.55 : 1;
      this.world.fillStyle(0x090817, 0.35); this.world.fillEllipse(400, 173, 54, 12);
      this.world.fillStyle(0x1a1532, bossAlpha); this.world.fillEllipse(397, 137, 39, 57);
      this.world.fillStyle(0x302448, bossAlpha); this.world.fillEllipse(397, 124, 27, 37);
      this.world.fillStyle(0x0b0a1b, 0.9); this.world.fillEllipse(397, 125, 17, 26);
      rect(this.world, 386, 119, 4, 3, 0xc7b0d5, bossAlpha);
      rect(this.world, 402, 119, 4, 3, 0xc7b0d5, bossAlpha);
      this.world.fillStyle(0x75658e, 0.22); this.world.fillCircle(397, 139, 35 + Math.sin(this.elapsed * 3) * 3);
      for (let i = 0; i < 4; i++) {
        const angle = this.elapsed * 0.8 + i * Math.PI / 2;
        const x = 397 + Math.cos(angle) * 29, y = 135 + Math.sin(angle) * 25;
        this.world.fillStyle(0x9282ad, 0.62); this.world.fillCircle(x, y, 2);
      }
      // A barra do chefe é criada uma única vez no HUD; aqui ficam apenas os efeitos.
      this.bullets.forEach((bullet) => {
        this.world.fillStyle(0xbba1d1, 0.2); this.world.fillCircle(bullet.x, bullet.y, 9);
        this.world.fillStyle(0xe5c9ec, 0.95); this.world.fillCircle(bullet.x, bullet.y, 3);
      });
      const phase = this.bossCycle % 5.2;
      if (phase >= 2.45 && phase <= 4.25 && !this.bossDefeated) {
        this.world.fillStyle(0xb4a0d7, 0.14 + Math.sin(this.elapsed * 9) * 0.05);
        this.world.fillCircle(397, 137, 39);
        this.world.lineStyle(1, 0xe3d2f2, 0.72); this.world.strokeCircle(397, 137, 24);
      }
    }

    // Pequena pista do Bob — uma pegada luminosa perto da rota final, sem revelar sua presença.
    if (this.activatedNodes.every(Boolean)) {
      const pawX = 440, pawY = 211 + Math.sin(this.elapsed * 2) * 2;
      this.world.fillStyle(0xd6c2e9, 0.42);
      this.world.fillEllipse(pawX, pawY + 3, 8, 5);
      this.world.fillCircle(pawX - 5, pawY - 2, 2); this.world.fillCircle(pawX, pawY - 5, 2);
      this.world.fillCircle(pawX + 5, pawY - 2, 2);
    }

    this.bullets.forEach((bullet) => {
      this.effects.fillStyle(0xd6c4ed, 0.13); this.effects.fillCircle(bullet.x, bullet.y, 10);
      this.effects.fillStyle(0xe7d8f5, 0.9); this.effects.fillCircle(bullet.x, bullet.y, 2);
    });

    const bob = this.player.moving ? Math.sin(this.player.walkTime) * 1.4 : Math.sin(this.elapsed * 1.5) * 0.5;
    if (this.invulnerable > 0 && Math.floor(this.elapsed * 12) % 2 === 0) {
      // Piscar discreto ao receber um impacto.
    } else {
      syncSolSprite(this, Math.round(this.player.x - 13), Math.round(this.player.y - 36 + bob), 1, this.player.brightness, this.player.moving, this.player.walkTime, true, this.attackCooldown > 0.2, this.player.backFacing, this.player.facing);
    }
    // Pequenas faíscas mostram que ainda resta luz no fragmento.
    this.effects.fillStyle(0xffd98a, 0.28); this.effects.fillCircle(this.player.x + 11, this.player.y - 23, 10 + Math.sin(this.elapsed * 3) * 2);
    for (let i = 0; i < 3; i++) {
      const sx = this.player.x + 13 + Math.sin(this.elapsed * 2 + i) * 8;
      const sy = this.player.y - 24 + Math.cos(this.elapsed * 2.3 + i) * 7;
      rect(this.effects, sx, sy, 2, 2, 0xffe5ad, 0.5);
    }
  }

  showDialogue(lines, onComplete = () => {}) {
    if (this.dialogueOpen) return;
    this.dialogueOpen = true;
    let index = 0;
    const modal = this.add.container(0, 0).setDepth(30);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.61).setInteractive();
    const frame = panel(this, 20, 174, 440, 82, 0.98);
    const speaker = this.add.text(32, 183, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#d7c7f1' });
    const body = this.add.text(32, 201, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#fff0d7', wordWrap: { width: 390 }, lineSpacing: 2 });
    const action = this.add.text(443, 243, 'SEGUIR ▶', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#e8dcff' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, speaker, body, action]);
    let closed = false;
    const render = () => {
      speaker.setText(lines[index].speaker);
      body.setText(lines[index].text);
      action.setText(index === lines.length - 1 ? 'CONCLUIR ▶' : 'CONTINUAR ▶');
    };
    const finish = () => {
      if (closed) return;
      closed = true;
      this.input.keyboard.off('keydown-SPACE', keyboardNext);
      this.input.keyboard.off('keydown-ENTER', keyboardNext);
      modal.destroy(true);
      this.dialogueOpen = false;
      onComplete();
    };
    const next = () => {
      if (closed) return;
      if (index < lines.length - 1) { index += 1; render(); }
      else finish();
    };
    const keyboardNext = () => next();
    action.on('pointerdown', (pointer, localX, localY, event) => { event?.stopPropagation?.(); next(); });
    shade.on('pointerdown', next);
    this.input.keyboard.on('keydown-SPACE', keyboardNext);
    this.input.keyboard.on('keydown-ENTER', keyboardNext);
    render();
  }

  showToast(message) {
    if (this.toast?.active) this.toast.destroy();
    const toast = this.add.text(240, 55, message, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d7', backgroundColor: '#27213e',
      padding: { x: 7, y: 5 }, align: 'center', wordWrap: { width: 360 }
    }).setOrigin(0.5).setDepth(18);
    this.toast = toast;
    this.time.delayedCall(2600, () => {
      if (toast.active) toast.destroy();
      if (this.toast === toast) this.toast = null;
    });
  }
}


/*
 * FASE 5 — O NÚCLEO
 * Sol, Vênus e Bob enfrentam juntos o Vazio. O fragmento solar quase se apaga
 * ao libertar Bob; depois, Sol aprende que também pode receber cuidado.
 */
class FifthStageScene extends Phaser.Scene {
  constructor() { super('FifthStageScene'); }

  preload() { preloadBackground(this, 'bg-core'); }

  create() {
    this.player = { x: 54, y: 194, speed: 82, facing: 1, backFacing: false, brightness: 0.22, moving: false, walkTime: 0 };
    this.venusX = 265;
    this.venusY = 184;
    this.elapsed = 0;
    this.dialogueOpen = false;
    this.stageFinished = false;
    this.mode = 'opening'; // opening -> soloBoss -> rescue -> teamBoss -> ending
    this.bobFreed = false;
    this.bobStrikeTimer = 2.7;
    this.bobAttackFlash = 0;
    this.bullets = [];
    this.bossHp = 2;
    this.bossCycle = 0;
    this.bossAttackTimer = 1.6;
    this.attackCooldown = 0;
    this.invulnerable = 0;
    this.lives = 3;
    this.bossHitFlash = 0;
    this.touch = { left: false, right: false, up: false, down: false };
    this.toast = null;

    placeBackground(this, 'bg-core');
    this.bg = this.add.graphics();
    this.world = this.add.graphics();
    this.effects = this.add.graphics();
    createHeroSpriteObjects(this);
    this.drawBackground();
    this.drawHUD();
    this.drawWorld();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E');
    this.input.keyboard.on('keydown-E', () => this.interact());
    this.input.keyboard.on('keydown-SPACE', () => {
      if (!this.dialogueOpen && !this.stageFinished) this.attackOrAct();
    });
    this.createTouchControls();
    addSceneMenuButton(this);

    this.showDialogue([
      { speaker: 'NARRADOR', text: 'No coração de Vênus, o quinto fragmento repousa diante do núcleo. A última etapa da jornada está ao alcance.' },
      { speaker: 'VÊNUS', text: 'Cheguei até aqui. Cada passo foi meu, mesmo quando parecia difícil demais continuar.' },
      { speaker: 'NARRADOR', text: 'Vênus recolhe o último fragmento. Sua luz começa a recuperar as cores que pareciam perdidas.' },
      { speaker: 'SOL', text: 'Você conseguiu... Mas há algo preso neste lugar. Uma presença antiga ainda se alimenta da escuridão.' },
      { speaker: 'NARRADOR', text: 'O Vazio se ergue diante do núcleo. Desta vez, Sol precisará encarar a criatura e também reconhecer os próprios limites.' }
    ], () => {
      this.mode = 'soloBoss';
      this.bossCycle = 0;
      this.bossAttackTimer = 1.25;
      this.showToast('Desvie dos pulsos. Use ESPAÇO / AÇÃO quando o núcleo do Vazio se abrir.');
    });
  }

  drawBackground() {
    const g = this.bg;
    g.clear();
    placeBackground(this, 'bg-core');
    return;
    const bands = [0x09091d, 0x11102a, 0x1c1536, 0x302047, 0x47294e];
    bands.forEach((color, i) => rect(g, 0, i * 35, GAME_WIDTH, 36, color));
    drawStars(g, 527, true);

    // O núcleo de Vênus ocupa o centro do cenário, envolto por anéis de energia.
    g.fillStyle(0x9f5c95, 0.11); g.fillCircle(260, 105, 102);
    g.fillStyle(0xe39cba, 0.09); g.fillCircle(260, 105, 76);
    g.lineStyle(2, 0xd59bc0, 0.23); g.strokeCircle(260, 105, 92);
    g.lineStyle(1, 0xf0c8a8, 0.2); g.strokeCircle(260, 105, 108);
    g.fillStyle(0x5c355f, 0.5); g.fillCircle(260, 105, 47);
    g.fillStyle(0xb86b9d, 0.48); g.fillCircle(260, 105, 34);
    g.fillStyle(0xf0b5c8, 0.55); g.fillCircle(251, 96, 18);
    g.fillStyle(0x372448, 0.72); g.fillCircle(269, 112, 19);
    g.lineStyle(3, 0xe0a5bd, 0.65); g.strokeEllipse(260, 108, 122, 30);
    g.lineStyle(1, 0xffdbb2, 0.48); g.strokeEllipse(260, 108, 137, 34);

    // Plataformas e pequenos cristais ao redor do coração.
    rect(g, 0, 230, GAME_WIDTH, 40, 0x17142e, 0.95);
    rect(g, 0, 230, GAME_WIDTH, 3, 0x92638e, 0.52);
    [[40,211],[93,219],[158,207],[324,215],[430,207],[454,220]].forEach(([x,y],i) => {
      rect(g, x, y, 5, 10 + (i % 3) * 3, i % 2 ? 0x8e669d : 0xb57e9e, 0.55);
      rect(g, x + 1, y - 3, 3, 3, 0xf2c8ad, 0.6);
    });
    // Colunas fragmentadas dão a sensação de um santuário antigo.
    rect(g, 18, 141, 8, 83, 0x29213d, 0.8);
    rect(g, 14, 137, 16, 6, 0x63436a, 0.8);
    rect(g, 454, 134, 8, 90, 0x29213d, 0.8);
    rect(g, 450, 130, 16, 6, 0x63436a, 0.8);
    // Veios de luz no chão.
    line(g, 58, 232, 178, 232, 0xc08ab0, 1, 0.35);
    line(g, 293, 232, 418, 232, 0xc08ab0, 1, 0.35);
  }

  drawHUD() {
    panel(this, 8, 8, 148, 33, 0.92).setDepth(5);
    this.add.text(16, 13, 'SOL · LUZ RESTANTE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#ffe2a0' }).setDepth(6);
    this.lightText = this.add.text(16, 26, 'LUZ  ●', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    panel(this, 334, 8, 138, 33, 0.92).setDepth(5);
    this.add.text(342, 13, 'O NÚCLEO', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe2a0' }).setDepth(6);
    this.progressText = this.add.text(342, 26, '5 / 5 fragmentos', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d5' }).setDepth(6);
    this.hintText = this.add.text(240, 252, 'WASD / SETAS: mover   E: interagir   ESPAÇO: luz', {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#eee0ec', backgroundColor: '#211932', padding: { x: 5, y: 3 }
    }).setOrigin(0.5).setDepth(6);
  }

  createTouchControls() {
    if (!isTouchDevice()) return;
    this.touchControls = [];
    const addButton = (label, x, y, key, repeat = true) => {
      const bg = this.add.graphics().setDepth(10);
      const draw = (down) => {
        bg.clear();
        bg.fillStyle(down ? 0x896d9c : 0x251d3d, down ? 0.94 : 0.78);
        bg.fillRoundedRect(x - 15, y - 12, 30, 24, 4);
        bg.lineStyle(1, 0xe0c18f, 0.85); bg.strokeRoundedRect(x - 15, y - 12, 30, 24, 4);
      };
      draw(false);
      this.add.text(x, y, label, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: label === 'AÇÃO' ? '8px' : '11px', color: '#fff0d7' }).setOrigin(0.5).setDepth(11);
      const hit = this.add.rectangle(x, y, 42, 36, 0xffffff, 0.001).setDepth(12).setInteractive();
      hit.on('pointerdown', () => { draw(true); if (repeat) this.touch[key] = true; else this.attackOrAct(); });
      const release = () => { draw(false); if (repeat) this.touch[key] = false; };
      hit.on('pointerup', release);
      hit.on('pointerupoutside', release);
      this.touchControls.push({ key, repeat, release });
    };
    addButton('◀', 34, 229, 'left');
    addButton('▶', 70, 229, 'right');
    addButton('▲', 52, 202, 'up');
    addButton('▼', 52, 245, 'down');
    addButton('AÇÃO', 414, 238, 'action', false);
  }

  update(time, delta) {
    if (this.stageFinished || this.dialogueOpen) return;
    const dt = Math.min(delta / 1000, 0.04);
    this.elapsed += dt;
    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touch.right;
    const up = this.cursors.up.isDown || this.keys.W.isDown || this.touch.up;
    const down = this.cursors.down.isDown || this.keys.S.isDown || this.touch.down;
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    this.player.moving = dx !== 0 || dy !== 0;
    if (Math.abs(dy) > Math.abs(dx)) this.player.backFacing = dy < 0;
    else if (dx !== 0) this.player.backFacing = false;
    if (dx !== 0) this.player.facing = Math.sign(dx);
    if (this.player.moving) this.player.walkTime += dt * 10;
    this.player.x = Phaser.Math.Clamp(this.player.x + dx * this.player.speed * dt, 18, 458);
    this.player.y = Phaser.Math.Clamp(this.player.y + dy * this.player.speed * dt, 130, 225);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.bossHitFlash = Math.max(0, this.bossHitFlash - dt);
    this.bobAttackFlash = Math.max(0, this.bobAttackFlash - dt);

    if (this.mode === 'soloBoss' || this.mode === 'teamBoss') this.updateBoss(dt);
    if (this.mode === 'teamBoss' && this.bobFreed) {
      this.bobStrikeTimer -= dt;
      if (this.bobStrikeTimer <= 0) {
        this.bobAttackFlash = 0.45;
        this.bobStrikeTimer = 3.6;
      }
    }
    this.drawWorld();
    const lights = Math.max(1, Math.round(this.player.brightness * 5));
    this.lightText.setText(`LUZ  ${'● '.repeat(lights).trim()}`);
    this.progressText.setText(this.mode === 'soloBoss' ? `Vazio: ${this.bossHp} / 2` : this.mode === 'teamBoss' ? 'Bob + Vênus + Sol' : this.mode === 'rescue' ? 'Selo de Bob' : '5 / 5 fragmentos');
  }

  updateBoss(dt) {
    this.bossCycle += dt;
    this.bossAttackTimer -= dt;
    if (this.bossAttackTimer <= 0) {
      this.spawnBossBullet();
      this.bossAttackTimer = this.mode === 'teamBoss' ? 2.7 : 2.15;
    }
    this.bullets = this.bullets.filter((bullet) => {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (this.invulnerable <= 0 && Math.hypot(this.player.x - bullet.x, this.player.y - bullet.y) < 12) {
        this.lives -= 1;
        this.invulnerable = 1.15;
        this.player.brightness = Math.max(0.08, this.player.brightness - 0.012);
        this.showToast(`O pulso atingiu Sol. Energia: ${this.lives}.`);
        if (this.lives <= 0) {
          this.lives = 3;
          this.player.x = 54;
          this.player.y = 194;
          this.bullets = [];
          this.showToast('Sol recupera o equilíbrio. A tentativa continua.');
        }
        return false;
      }
      return bullet.x > -20 && bullet.x < 500 && bullet.y > 105 && bullet.y < 255;
    });
  }

  spawnBossBullet() {
    const startX = 397, startY = 144;
    const dx = this.player.x - startX;
    const dy = this.player.y - startY;
    const length = Math.hypot(dx, dy) || 1;
    const speed = this.mode === 'teamBoss' ? 66 : 78;
    this.bullets.push({ x: startX, y: startY, vx: (dx / length) * speed, vy: (dy / length) * speed });
  }

  attackOrAct() {
    if (this.stageFinished || this.dialogueOpen) return;
    if (this.mode === 'rescue') { this.interact(); return; }
    if (this.mode !== 'soloBoss' && this.mode !== 'teamBoss') { this.interact(); return; }
    if (this.attackCooldown > 0) return;
    const phase = this.bossCycle % 5.0;
    if (phase < 2.1 || phase > 4.0) {
      this.showToast('Aguarde a abertura do núcleo. Desvie dos pulsos enquanto isso.');
      this.attackCooldown = 0.5;
      return;
    }
    this.attackCooldown = 0.85;
    this.bullets = [];
    this.bossHitFlash = 0.4;
    if (this.mode === 'soloBoss') {
      this.bossHp -= 1;
      this.showToast(this.bossHp > 0 ? 'A luz alcançou uma das camadas do Vazio!' : 'A forma do Vazio vacila. Algo está preso atrás dele.');
      if (this.bossHp <= 0) this.beginRescueSequence();
    } else {
      this.showToast('A luz de Sol encontra a marca deixada por Bob!');
      this.finishFinalBattle();
    }
  }

  interact() {
    if (this.stageFinished || this.dialogueOpen) return;
    if (this.mode === 'rescue') {
      const distance = Math.hypot(this.player.x - this.bobX, this.player.y - this.bobY);
      if (distance > 42) {
        this.showToast('Aproxime-se do pequeno companheiro e pressione E / AÇÃO.');
        return;
      }
      this.freeBobSequence();
      return;
    }
    if (this.mode === 'soloBoss' || this.mode === 'teamBoss') {
      this.showToast('Concentre-se no Vazio. Use ESPAÇO / AÇÃO quando o núcleo se abrir.');
    }
  }

  beginRescueSequence() {
    this.mode = 'rescue';
    this.bullets = [];
    this.bobX = 389;
    this.bobY = 190;
    this.player.x = Math.min(this.player.x, 330);
    this.player.brightness = 0.12;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Quando o Vazio vacila, uma forma pequena aparece atrás da sombra. Há um selo prendendo um cão de corpo comprido e orelhas caídas.' },
      { speaker: 'SOL', text: 'Bob... Então era você quem deixava aquelas marcas pelo caminho.' },
      { speaker: 'NARRADOR', text: 'O pequeno companheiro está preso. Ao lado dele, um brinquedo vermelho permanece protegido dentro do selo.' },
      { speaker: 'SOL', text: 'Eu não tenho muita luz sobrando. Mas não vou deixar você preso aqui.' },
      { speaker: 'NARRADOR', text: 'Aproxime-se de Bob e pressione E ou AÇÃO para oferecer o que resta do fragmento solar.' }
    ], () => this.showToast('Vá até Bob. Aproxime-se e pressione E / AÇÃO.'));
  }

  freeBobSequence() {
    if (this.bobFreed || this.mode !== 'rescue') return;
    this.bobFreed = true;
    this.player.brightness = 0.045;
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Sol encosta as mãos no selo e entrega quase toda a energia que ainda resta em seu fragmento.' },
      { speaker: 'NARRADOR', text: 'A luz se espalha pelas rachaduras. O selo se parte em pequenos pontos dourados.' },
      { speaker: 'BOB', text: 'Au! Au!' },
      { speaker: 'NARRADOR', text: 'Bob desperta, sacode as orelhas e corre em direção ao Vazio. Suas mordidas e marcas de garra riscam a sombra.' },
      { speaker: 'VÊNUS', text: 'Bob! Você está aqui... Eu senti tanto a sua falta!' },
      { speaker: 'NARRADOR', text: 'Vênus recolhe o quinto fragmento. Então percebe Sol, quase sem brilho, e corre até ele.' },
      { speaker: 'VÊNUS', text: 'Eu te amo. Você já fez muito. Pode descansar; não precisa continuar se apagando para ficar ao meu lado.' },
      { speaker: 'SOL', text: 'Eu escolho ficar porque te amo. Não para provar nada, nem para carregar tudo sozinho. Aprendi que também posso receber cuidado.' },
      { speaker: 'NARRADOR', text: 'A luz de Sol não volta por obrigação. Ela reacende quando ele aceita que não precisa enfrentar tudo sozinho.' }
    ], () => {
      this.player.brightness = 0.42;
      this.venusX = 307;
      this.mode = 'teamBoss';
      this.bossCycle = 0;
      this.bossAttackTimer = 1.6;
      this.bullets = [];
      this.bobStrikeTimer = 1.1;
      this.showToast('Agora os três estão juntos. Aguarde a abertura do Vazio e lance a última luz.');
    });
  }

  finishFinalBattle() {
    if (this.mode !== 'teamBoss') return;
    this.mode = 'ending';
    this.bullets = [];
    this.showDialogue([
      { speaker: 'NARRADOR', text: 'Bob avança mais uma vez, deixando marcas de mordida e arranhões na sombra. Vênus ergue o cajado e ilumina o núcleo.' },
      { speaker: 'SOL', text: 'Agora eu entendo. Não preciso fazer tudo sozinho. Podemos enfrentar isso juntos.' },
      { speaker: 'NARRADOR', text: 'No instante em que o núcleo se abre, Sol lança sua luz. Os três movimentos se encontram e o Vazio é selado novamente.' },
      { speaker: 'VÊNUS', text: 'Eu continuo sendo capaz de caminhar com minhas próprias pernas. Mas agora sei que posso aceitar companhia sem deixar de ser quem sou.' },
      { speaker: 'SOL', text: 'E eu continuo aprendendo. Amar também é ouvir, respeitar, reconhecer os erros e aceitar cuidado.' },
      { speaker: 'NARRADOR', text: 'O Vazio não desaparece para sempre. Mas já não ocupa todo o céu. Vênus recupera o próprio brilho, e Sol descobre que sua luz também merece descanso.' },
      { speaker: 'NARRADOR', text: 'Bob se aconchega perto de Vênus. Os três observam o horizonte. A jornada termina; a história deles continua.' }
    ], () => this.finishStage());
  }

  drawWorld() {
    this.world.clear();
    this.effects.clear();
    if (this.heroSprites?.bob) { this.heroSprites.bob.setVisible(false); this.heroSprites.bob._groundShadow?.setVisible(false); }

    // Fragmento final e Vênus: ela é quem recolhe o último cristal.
    this.world.fillStyle(0xffd2aa, 0.2 + Math.sin(this.elapsed * 2) * 0.04);
    this.world.fillCircle(266, 144, 18);
    this.world.fillStyle(0xffe5a7, 0.95); this.world.fillRect(263, 138, 6, 12);
    syncVenusSprite(this, Math.round(this.venusX - 12), 148, 1.02, false, false, 0, false);

    // O Vazio é uma massa de sombra com um núcleo rítmico exposto em janelas.
    if (this.mode === 'soloBoss' || this.mode === 'rescue' || this.mode === 'teamBoss' || this.mode === 'ending') {
      const alpha = this.bossHitFlash > 0 ? 0.55 : 1;
      this.world.fillStyle(0x080713, 0.28); this.world.fillEllipse(398, 191, 76, 17);
      this.world.fillStyle(0x161225, alpha); this.world.fillEllipse(398, 142, 48, 73);
      this.world.fillStyle(0x332342, alpha); this.world.fillEllipse(398, 127, 34, 49);
      this.world.fillStyle(0x090816, 0.96); this.world.fillEllipse(398, 125, 21, 32);
      this.world.fillStyle(0x9e82b2, 0.6); this.world.fillCircle(390, 117, 3); this.world.fillCircle(406, 117, 3);
      if (this.mode === 'soloBoss' || this.mode === 'teamBoss') {
        const phase = this.bossCycle % 5.0;
        if (phase >= 2.1 && phase <= 4.0) {
          this.world.fillStyle(0xb7a0d7, 0.17 + Math.sin(this.elapsed * 9) * 0.05);
          this.world.fillCircle(398, 137, 34);
          this.world.lineStyle(2, 0xf2d6f0, 0.78); this.world.strokeCircle(398, 137, 24);
          this.world.fillStyle(0xffedbe, 0.85); this.world.fillCircle(398, 137, 5);
        }
      }
      // Marcas de garra deixadas por Bob após ser libertado.
      if (this.bobFreed && (this.bobAttackFlash > 0 || this.mode === 'teamBoss' || this.mode === 'ending')) {
        this.world.lineStyle(2, 0xf0c4a7, 0.9);
        this.world.beginPath(); this.world.moveTo(383, 112); this.world.lineTo(393, 128); this.world.moveTo(394, 107); this.world.lineTo(401, 126); this.world.moveTo(406, 110); this.world.lineTo(411, 126); this.world.strokePath();
      }
    }

    // Selo de Bob e o pequeno brinquedo vermelho que ficou com ele.
    if (this.mode === 'rescue' && !this.bobFreed) {
      this.world.fillStyle(0x9d84c3, 0.12 + Math.sin(this.elapsed * 3) * 0.025); this.world.fillCircle(this.bobX + 7, this.bobY - 8, 30);
      this.world.lineStyle(2, 0xc3a6d7, 0.85); this.world.strokeCircle(this.bobX + 7, this.bobY - 8, 25);
      this.world.lineStyle(1, 0xf0d4a9, 0.68); this.world.strokeCircle(this.bobX + 7, this.bobY - 8, 18);
      syncBobSprite(this, this.bobX - 10, this.bobY - 26 + Math.sin(this.elapsed * 3) * 1.2, 1.05, 7);
      // Referência discreta ao brinquedo do Bob: um pequeno boneco vermelho com olhos claros.
      rect(this.world, this.bobX - 23, this.bobY - 10, 8, 12, 0x9c2837);
      rect(this.world, this.bobX - 24, this.bobY - 13, 10, 5, 0xc43b47);
      rect(this.world, this.bobX - 23, this.bobY - 12, 2, 2, 0xf4e5e9); rect(this.world, this.bobX - 19, this.bobY - 12, 2, 2, 0xf4e5e9);
    }
    if (this.bobFreed) {
      const bobY = 174 + Math.sin(this.elapsed * 8) * (this.mode === 'teamBoss' ? 3 : 1);
      const bobFrame = this.bobAttackFlash > 0 ? 5 : (Math.floor(this.elapsed * 5) % 2 ? 2 : 1);
      syncBobSprite(this, Math.round(327 + Math.sin(this.elapsed * 2.2) * 10), Math.round(bobY - 12), 1.05, bobFrame);
      // Pequenas patas luminosas mostram a investida do companheiro.
      if (this.bobAttackFlash > 0) {
        this.effects.fillStyle(0xf6d5a9, 0.2); this.effects.fillCircle(377, 142, 20);
        this.world.fillStyle(0xffd6a7, 0.85); this.world.fillCircle(382, 138, 3); this.world.fillCircle(390, 132, 2);
      }
    }

    this.bullets.forEach((bullet) => {
      this.effects.fillStyle(0xe0bee8, 0.16); this.effects.fillCircle(bullet.x, bullet.y, 10);
      this.effects.fillStyle(0xf2d6f1, 0.92); this.effects.fillCircle(bullet.x, bullet.y, 3);
    });

    const bob = this.player.moving ? Math.sin(this.player.walkTime) * 1.5 : Math.sin(this.elapsed * 1.5) * 0.5;
    if (!(this.invulnerable > 0 && Math.floor(this.elapsed * 12) % 2 === 0)) {
      // Na fase final, o rosto já está revelado desde o ponto de virada da terceira fase.
      syncSolSprite(this, Math.round(this.player.x - 13), Math.round(this.player.y - 36 + bob), 1, this.player.brightness, this.player.moving, this.player.walkTime, true, this.attackCooldown > 0.2, this.player.backFacing, this.player.facing);
    }
    this.effects.fillStyle(0xffd98a, Math.max(0.04, this.player.brightness * 0.3));
    this.effects.fillCircle(this.player.x + 12, this.player.y - 22, 7 + this.player.brightness * 9);
    for (let i = 0; i < 3; i++) {
      const sx = this.player.x + 13 + Math.sin(this.elapsed * 2 + i) * 8;
      const sy = this.player.y - 24 + Math.cos(this.elapsed * 2.3 + i) * 7;
      rect(this.effects, sx, sy, 2, 2, 0xffe5ad, Math.max(0.2, this.player.brightness));
    }
  }

  showDialogue(lines, onComplete = () => {}) {
    if (this.dialogueOpen) return;
    this.dialogueOpen = true;
    let index = 0;
    const modal = this.add.container(0, 0).setDepth(30);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x080817, 0.65).setInteractive();
    const frame = panel(this, 18, 171, 444, 86, 0.98);
    const speaker = this.add.text(30, 180, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#e3c8ed' });
    const body = this.add.text(30, 199, '', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '10px', color: '#fff0d7', wordWrap: { width: 400 }, lineSpacing: 2 });
    const action = this.add.text(444, 244, 'SEGUIR ▶', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffe5b1' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, speaker, body, action]);
    let closed = false;
    const render = () => {
      speaker.setText(lines[index].speaker);
      body.setText(lines[index].text);
      action.setText(index === lines.length - 1 ? 'CONCLUIR ▶' : 'CONTINUAR ▶');
    };
    const finish = () => {
      if (closed) return;
      closed = true;
      this.input.keyboard.off('keydown-SPACE', keyboardNext);
      this.input.keyboard.off('keydown-ENTER', keyboardNext);
      modal.destroy(true);
      this.dialogueOpen = false;
      onComplete();
    };
    const next = () => {
      if (closed) return;
      if (index < lines.length - 1) { index += 1; render(); }
      else finish();
    };
    const keyboardNext = () => next();
    action.on('pointerdown', (pointer, localX, localY, event) => { event?.stopPropagation?.(); next(); });
    shade.on('pointerdown', next);
    this.input.keyboard.on('keydown-SPACE', keyboardNext);
    this.input.keyboard.on('keydown-ENTER', keyboardNext);
    render();
  }

  showToast(message) {
    if (this.toast?.active) this.toast.destroy();
    const toast = this.add.text(240, 55, message, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0d7', backgroundColor: '#3b2d3b',
      padding: { x: 7, y: 5 }, align: 'center', wordWrap: { width: 360 }
    }).setOrigin(0.5).setDepth(18);
    this.toast = toast;
    this.time.delayedCall(2600, () => {
      if (toast.active) toast.destroy();
      if (this.toast === toast) this.toast = null;
    });
  }

  finishStage() {
    if (this.stageFinished) return;
    this.stageFinished = true;
    const backdrop = this.add.graphics().setDepth(39);
    drawSky(backdrop, 'cosmic', 777);
    backdrop.fillStyle(0x140f2c, 0.45); backdrop.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    drawVenusPlanet(backdrop, 240, 92, 68, false);
    drawSunOrb(backdrop, 178, 118, 15, false);
    if (this.textures.exists('bob-sprites')) {
      this.add.ellipse(246, 201, 32, 7, 0x090b13, 0.36).setDepth(38.7);
      this.add.sprite(246, 200, 'bob-sprites', 6).setOrigin(0.5, 1).setScale(0.30).setDepth(39);
    } else {
      drawBob(backdrop, 226, 169, 1.15, true);
    }
    drawHoodedSol(backdrop, 175, 142, 0.92, 0.55, true);
    drawVenusHero(backdrop, 263, 132, 1.05, false);

    const modal = this.add.container(0, 0).setDepth(40);
    const shade = this.add.rectangle(240, 135, 480, 270, 0x090817, 0.72);
    const frame = panel(this, 34, 25, 412, 220, 0.98);
    const title = this.add.text(240, 42, 'PARA A RAFA', { fontFamily: 'Georgia, serif', fontSize: '18px', color: '#ffe4a8', stroke: '#503154', strokeThickness: 2 }).setOrigin(0.5);
    const subtitle = this.add.text(240, 63, 'SOL · VÊNUS · BOB', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#f3bfd7', letterSpacing: 2 }).setOrigin(0.5);
    const message = 'Rafa, ao longo de tudo, aprendi a amar melhor. Não sou perfeito, erro muito e ainda vou errar, mas nunca vou desistir de nós. Vou continuar aprendendo e melhorando quantas vezes forem necessárias.';
    const body = this.add.text(240, 113, message, {
      fontFamily: 'Georgia, serif', fontSize: '12px', color: '#fff0df', align: 'center',
      wordWrap: { width: 340 }, lineSpacing: 5
    }).setOrigin(0.5);
    const love = this.add.text(240, 178, 'Te amo. ♥', { fontFamily: 'Georgia, serif', fontSize: '16px', color: '#ffd58d' }).setOrigin(0.5);
    const finalLine = this.add.text(240, 197, 'FIM... A NOSSA HISTÓRIA CONTINUA.', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '8px', color: '#d9c3e6' }).setOrigin(0.5);
    const chapters = this.add.text(145, 225, 'CAPÍTULOS', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#fff0bd', backgroundColor: '#80575a', padding: { x: 8, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const menu = this.add.text(335, 225, 'MENU', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '9px', color: '#ffda91', backgroundColor: '#50383a', padding: { x: 12, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    modal.add([shade, frame, title, subtitle, body, love, finalLine, chapters, menu]);
    chapters.on('pointerdown', () => navigateToScene('ChapterSelectScene', undefined, this));
    menu.on('pointerdown', () => returnToMainMenu(this));
  }
}


const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#09091d',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  input: { activePointers: 3 },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT
  },
  scene: [MenuScene, ChapterSelectScene, IntroScene, FirstStageScene, SecondStageScene, ThirdStageScene, FourthStageScene, FifthStageScene]
};

const gameInstance = new Phaser.Game(config);

// Navegação de cenas usando exclusivamente o ScenePlugin, conforme o modelo de filas do Phaser.
// Cada chamada encerra a cena chamadora e inicia o destino. Ao sair da pausa, também
// encerra explicitamente a fase que estava suspensa, para ela não permanecer ativa por trás.
// Retorno confiável ao menu principal: em vez de tentar reutilizar uma cena Phaser
// que pode ter ficado pausada após várias transições, reinicia a página no mesmo URL.
// O jogo sempre inicia em MenuScene; assim, evita telas pretas causadas por cenas órfãs.
function returnToMainMenu(sourceScene = null) {
  if (typeof window === 'undefined' || !window.location) return false;
  if (window.__svReturningToMainMenu) return true;
  window.__svReturningToMainMenu = true;
  hideGameOverlay();
  try {
    window.location.reload();
    return true;
  } catch (error) {
    window.__svReturningToMainMenu = false;
    console.error('[Sol & Vênus] Não foi possível reiniciar no menu principal:', error);
    return false;
  }
}

const GAME_SCENE_KEYS = [
  'MenuScene', 'ChapterSelectScene', 'IntroScene',
  'FirstStageScene', 'SecondStageScene', 'ThirdStageScene',
  'FourthStageScene', 'FifthStageScene'
];

// Navegação centralizada no SceneManager. É importante usar o gerenciador do
// jogo, e não o ScenePlugin da fase pausada: o SceneManager continua processando
// a fila mesmo quando a cena de origem está em pausa.
let navigationSequence = 0;

function navigateToScene(target, data = undefined, sourceScene = null) {
  if (!gameInstance || !target || !GAME_SCENE_KEYS.includes(target)) return false;

  const manager = gameInstance.scene;
  const source = sourceScene || getNavigationScene();
  if (!manager || !source || !source.sys || !source.events) return false;
  const sourceKey = getSceneKey(source);
  if (!sourceKey || sourceKey === target) return false;
  if (typeof window !== 'undefined' && window.__svNavigationInFlight) return false;

  let destination;
  try { destination = manager.getScene(target); }
  catch (_) { destination = null; }
  if (!destination || !destination.events) return false;

  const routeId = ++navigationSequence;
  if (typeof window !== 'undefined') {
    window.__svNavigationInFlight = { id: routeId, from: sourceKey, to: target };
  }
  source._svNavigationPending = true;

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    if (typeof window !== 'undefined' && window.__svNavigationInFlight?.id === routeId) {
      window.__svNavigationInFlight = null;
    }
    source._svNavigationPending = false;
    if (Object.prototype.hasOwnProperty.call(source, '_transitioning')) source._transitioning = false;
  };

  destination.events.once(Phaser.Scenes.Events.START, release);
  source.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { source._svNavigationPending = false; });

  // Retira a camada HTML antes da troca para que ela não fique sobre a tela
  // de destino caso a origem tenha sido pausada.
  hideGameOverlay();

  try {
    // Encerra todas as cenas do jogo que ainda estejam rodando, pausadas ou
    // dormindo. Isso evita menus/capítulos em branco causados por cenas órfãs.
    for (const key of GAME_SCENE_KEYS) {
      let candidate = null;
      try { candidate = manager.getScene(key); } catch (_) {}
      const systems = candidate?.sys;
      const isRunning = !!(
        systems && (
          systems.isActive?.() ||
          systems.isPaused?.() ||
          systems.isSleeping?.()
        )
      );
      if (isRunning) manager.stop(key);
    }

    // Inicia o destino pela fila do SceneManager, que não depende do estado
    // (ativo ou pausado) da cena que solicitou a navegação.
    manager.start(target, data);
  } catch (error) {
    release();
    console.error('[Sol & Vênus] Falha ao trocar de cena:', error);
    return false;
  }

  // Desbloqueio de segurança caso o navegador interrompa o carregamento.
  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      if (window.__svNavigationInFlight?.id === routeId) release();
    }, 5000);
  }
  return true;
}

function getNavigationScene() {
  const overlayState = typeof window !== 'undefined' ? window.__svGameOverlayState : null;
  if (overlayState?.ownerScene?.scene) return overlayState.ownerScene;

  const priorities = [
    'ChapterSelectScene', 'MenuScene', 'IntroScene',
    'FirstStageScene', 'SecondStageScene', 'ThirdStageScene',
    'FourthStageScene', 'FifthStageScene'
  ];
  for (const key of priorities) {
    try {
      const scene = gameInstance.scene.getScene(key);
      const systems = scene?.sys;
      if (systems && (systems.isActive?.() || systems.isPaused?.())) return scene;
    } catch (_) { /* cena ainda não inicializada */ }
  }
  return null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (event) => {
    if ((event.key !== 'Escape' && event.code !== 'Escape') || event.repeat) return;
    const target = event.target;
    if (target && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName || ''))) return;

    const overlayState = window.__svGameOverlayState;
    if (overlayState?.mode === 'defeat') {
      event.preventDefault(); event.stopImmediatePropagation();
      return;
    }
    if (overlayState?.mode === 'pause' && overlayState.ownerScene?.scene) {
      event.preventDefault(); event.stopImmediatePropagation();
      resumePausedGameplay(overlayState.ownerScene);
      return;
    }
    if (overlayState?.mode === 'chapters' && overlayState.ownerScene?.scene) {
      event.preventDefault(); event.stopImmediatePropagation();
      overlayState.ownerScene.returnToMenu();
      return;
    }

    const currentScene = getNavigationScene();
    if (!currentScene || !currentScene.scene) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const key = getSceneKey(currentScene);

    if (key === 'MenuScene') {
      if (typeof currentScene.closeInfoModal === 'function') currentScene.closeInfoModal();
      return;
    }
    if (key === 'ChapterSelectScene') {
      currentScene.returnToMenu();
      return;
    }
    openPauseMenu(currentScene);
  }, true);

  // Backspace também retorna do seletor, exceto quando o usuário está digitando.
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Backspace' || event.repeat) return;
    const target = event.target;
    if (target && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName || ''))) return;
    const overlayState = window.__svGameOverlayState;
    const currentScene = overlayState?.ownerScene || getNavigationScene();
    if (currentScene && currentScene.scene && getSceneKey(currentScene) === 'ChapterSelectScene') {
      event.preventDefault(); event.stopImmediatePropagation(); currentScene.returnToMenu();
    }
  }, true);

  // Atalhos globais do seletor e da pausa HTML.
  window.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName || ''))) return;
    const overlayState = window.__svGameOverlayState;
    if (overlayState?.mode === 'pause' && overlayState.ownerScene && /^[1-2]$/.test(event.key)) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (event.key === '1') resumePausedGameplay(overlayState.ownerScene);
      if (event.key === '2') returnToMainMenu(overlayState.ownerScene);
      return;
    }
    const currentScene = getNavigationScene();
    if (!currentScene || !currentScene.scene) return;
    if (getSceneKey(currentScene) === 'ChapterSelectScene' && /^[1-6]$/.test(event.key)) {
      if (currentScene._transitioning) return;
      const chapter = currentScene.chapters && currentScene.chapters[Number(event.key) - 1];
      if (chapter) {
        event.preventDefault(); event.stopImmediatePropagation(); currentScene.launchChapter(chapter);
      }
    }
  }, true);

  // Dá foco ao canvas após o primeiro toque/clique para garantir que ESC funcione
  // em Mac/Windows mesmo quando o navegador não focaria o canvas por padrão.
  const focusCanvas = () => {
    const canvas = gameInstance.canvas;
    if (!canvas) return;
    canvas.setAttribute('tabindex', '0');
    try { canvas.focus({ preventScroll: true }); }
    catch (_) { canvas.focus(); }
  };
  if (gameInstance.canvas) {
    gameInstance.canvas.setAttribute('tabindex', '0');
    gameInstance.canvas.addEventListener('pointerdown', focusCanvas);
  } else {
    gameInstance.events.once('ready', () => {
      if (gameInstance.canvas) {
        gameInstance.canvas.setAttribute('tabindex', '0');
        gameInstance.canvas.addEventListener('pointerdown', focusCanvas);
      }
    });
  }
}
