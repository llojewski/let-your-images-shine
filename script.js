const canvas = document.getElementById('output-canvas');
const ctx = canvas.getContext('2d');
const imageInput = document.getElementById('image-input');
const generateButton = document.getElementById('generate-button');
const downloadButton = document.getElementById('download-button');
const presetSelect = document.getElementById('preset-select');
const captionGroup = document.getElementById('caption-group');
const captionInput = document.getElementById('caption-input');
const statusPill = document.getElementById('status-pill');
const tokenGrid = document.getElementById('token-grid');

const BRAND_TOKENS = {
  colors: {
    midnight: '#0d1b2a',
    ink: '#1b263b',
    mint: '#2ec4b6',
    cloud: '#f5f7fa',
    bone: '#ffffff'
  },
  shadows: {
    elevated: '0 24px 64px rgba(13, 27, 42, 0.24)',
    inset: 'inset 0 1px 0 rgba(255, 255, 255, 0.45)'
  },
  radii: {
    card: 32,
    frame: 24,
    chip: 12
  },
  spacing: {
    xl: 64,
    lg: 32,
    md: 20,
    sm: 12
  },
  typography: {
    font: 'Inter, "Helvetica Neue", Arial, sans-serif',
    captionSize: 36,
    captionWeight: 700,
    captionColor: '#0f172a'
  }
};

const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

let uploadedImage = null;

function setStatus(text, variant = 'info') {
  statusPill.textContent = text;
  statusPill.dataset.variant = variant;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  gradient.addColorStop(0, BRAND_TOKENS.colors.midnight);
  gradient.addColorStop(1, BRAND_TOKENS.colors.ink);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const noise = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  noise.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
  noise.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
  ctx.fillStyle = noise;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawImageOnBackground(img) {
  drawBackground();
  const padding = BRAND_TOKENS.spacing.xl;
  const targetWidth = CANVAS_WIDTH - padding * 2;
  const targetHeight = CANVAS_HEIGHT - padding * 2;
  const { width, height } = scaleToFit(img, targetWidth, targetHeight);
  const x = (CANVAS_WIDTH - width) / 2;
  const y = (CANVAS_HEIGHT - height) / 2;
  roundRect(x, y, width, height, BRAND_TOKENS.radii.card);
  ctx.clip();
  ctx.drawImage(img, x, y, width, height);
  ctx.restore();
}

function drawCaptioned(img, caption) {
  drawBackground();
  const padding = BRAND_TOKENS.spacing.lg;
  const imageAreaWidth = CANVAS_WIDTH - padding * 2;
  const imageAreaHeight = CANVAS_HEIGHT - padding * 3 - 120;
  const { width, height } = scaleToFit(img, imageAreaWidth, imageAreaHeight);
  const x = (CANVAS_WIDTH - width) / 2;
  const y = padding;
  roundRect(x, y, width, height, BRAND_TOKENS.radii.card);
  ctx.clip();
  ctx.drawImage(img, x, y, width, height);
  ctx.restore();

  if (caption) {
    ctx.font = `${BRAND_TOKENS.typography.captionWeight} ${BRAND_TOKENS.typography.captionSize}px ${BRAND_TOKENS.typography.font}`;
    ctx.fillStyle = BRAND_TOKENS.typography.captionColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, CANVAS_WIDTH / 2, CANVAS_HEIGHT - padding - 36);
  }
}

function drawFramed(img) {
  drawBackground();
  const padding = BRAND_TOKENS.spacing.xl;
  const framePadding = 28;
  const frameRadius = BRAND_TOKENS.radii.frame;
  const targetWidth = CANVAS_WIDTH - padding * 2 - framePadding * 2;
  const targetHeight = CANVAS_HEIGHT - padding * 2 - framePadding * 2;
  const { width, height } = scaleToFit(img, targetWidth, targetHeight);
  const x = (CANVAS_WIDTH - width) / 2;
  const y = (CANVAS_HEIGHT - height) / 2;

  ctx.fillStyle = BRAND_TOKENS.colors.bone;
  roundRect(x - framePadding, y - framePadding, width + framePadding * 2, height + framePadding * 2, frameRadius);
  ctx.shadowColor = 'rgba(13, 27, 42, 0.24)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 18;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  roundRect(x, y, width, height, frameRadius - 6);
  ctx.clip();
  ctx.drawImage(img, x, y, width, height);
  ctx.restore();
}

function scaleToFit(img, maxWidth, maxHeight) {
  const ratio = Math.min(maxWidth / img.width, maxHeight / img.height);
  return { width: img.width * ratio, height: img.height * ratio };
}

function roundRect(x, y, width, height, radius) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function renderTokens() {
  const tokens = [
    { label: 'Primary background', value: BRAND_TOKENS.colors.midnight, type: 'color' },
    { label: 'Secondary background', value: BRAND_TOKENS.colors.ink, type: 'color' },
    { label: 'Accent mint', value: BRAND_TOKENS.colors.mint, type: 'color' },
    { label: 'Surface', value: BRAND_TOKENS.colors.bone, type: 'color' },
    { label: 'Padding (xl)', value: `${BRAND_TOKENS.spacing.xl}px` },
    { label: 'Padding (lg)', value: `${BRAND_TOKENS.spacing.lg}px` },
    { label: 'Card radius', value: `${BRAND_TOKENS.radii.card}px` },
    { label: 'Frame radius', value: `${BRAND_TOKENS.radii.frame}px` },
    { label: 'Caption type', value: `${BRAND_TOKENS.typography.captionWeight} ${BRAND_TOKENS.typography.captionSize}px Inter` },
    { label: 'Caption color', value: BRAND_TOKENS.typography.captionColor, type: 'color' }
  ];

  tokens.forEach((token) => {
    const card = document.createElement('div');
    card.className = 'token-card';
    const label = document.createElement('strong');
    label.textContent = token.label;
    card.appendChild(label);

    if (token.type === 'color') {
      const swatch = document.createElement('div');
      swatch.className = 'swatch';
      swatch.style.background = token.value;
      card.appendChild(swatch);
    }

    const value = document.createElement('span');
    value.textContent = token.value;
    value.className = 'control-hint';
    card.appendChild(value);

    tokenGrid.appendChild(card);
  });
}

function validateFile(file) {
  if (!file) return false;
  if (!['image/png', 'image/jpeg'].includes(file.type)) {
    setStatus('Only JPG and PNG are allowed', 'error');
    return false;
  }
  if (file.size > MAX_FILE_SIZE) {
    setStatus('File size exceeds 10MB', 'error');
    return false;
  }
  setStatus('Image ready to format', 'ready');
  return true;
}

function updateButtons(enabled) {
  generateButton.disabled = !enabled;
  downloadButton.disabled = !enabled;
}

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!validateFile(file)) {
    updateButtons(false);
    return;
  }

  const reader = new FileReader();
  reader.onload = (loadEvent) => {
    const img = new Image();
    img.onload = () => {
      uploadedImage = img;
      updateButtons(true);
      setStatus('Image loaded. Choose a preset.', 'ready');
      if (presetSelect.value === 'captioned') {
        captionGroup.style.display = 'block';
      } else {
        captionGroup.style.display = 'none';
      }
    };
    img.src = loadEvent.target.result;
  };
  reader.readAsDataURL(file);
}

function renderPreset() {
  if (!uploadedImage) {
    setStatus('Upload an image first', 'error');
    updateButtons(false);
    return;
  }

  const preset = presetSelect.value;
  const caption = captionInput.value.trim();

  if (preset === 'brandBackground') {
    drawImageOnBackground(uploadedImage);
    setStatus('Applied: Image on Brand Background', 'ready');
  } else if (preset === 'captioned') {
    drawCaptioned(uploadedImage, caption);
    setStatus('Applied: Image + Caption', 'ready');
  } else if (preset === 'framed') {
    drawFramed(uploadedImage);
    setStatus('Applied: Framed Image', 'ready');
  }
}

function downloadImage() {
  const link = document.createElement('a');
  link.download = 'brand-image-1920x1080.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function init() {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  drawBackground();
  renderTokens();

  imageInput.addEventListener('change', handleImageUpload);
  presetSelect.addEventListener('change', renderPreset);
  captionInput.addEventListener('input', renderPreset);
  generateButton.addEventListener('click', renderPreset);
  downloadButton.addEventListener('click', downloadImage);

  captionGroup.style.display = 'none';
  setStatus('Waiting for an image', 'info');
}

init();
