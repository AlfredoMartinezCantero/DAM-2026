// Coordenadas del mapa en fracciones de una vuelta al mundo (Web Mercator).
const projectY = latitude => {
  const radians = Math.max(-85.05113, Math.min(85.05113, latitude)) * Math.PI / 180;
  return (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2;
};
const latitudeAt = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;

export class RouteMap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.center = [.5, .5];
    this.zoom = 2;
    this.lines = [];
    this.tiles = new Map();
    this.online = false;
    this.fitted = true;
    new ResizeObserver(() => this.fitted ? this.fit() : this.draw()).observe(canvas);
    canvas.onpointerdown = e => {
      if (!this.lines.length) return;
      this.drag = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (!this.drag) return;
      const scale = this.scale();
      this.center[0] -= (e.clientX - this.drag[0]) / scale;
      this.center[1] = Math.max(0, Math.min(1, this.center[1] - (e.clientY - this.drag[1]) / scale));
      this.drag = [e.clientX, e.clientY];
      this.fitted = false;
      this.draw();
    };
    canvas.onlostpointercapture = () => { this.drag = null; };
  }
  scale() { return 256 * 2 ** this.zoom; }
  setGeometry(geometry) {
    this.bounds = [Infinity, Infinity, -Infinity, -Infinity];
    let anchor;
    this.lines = geometry.map(line => {
      let last = anchor;
      return line.map(([lat, lon]) => {
        let x = (lon + 180) / 360;
        if (last !== undefined) x += Math.round(last - x);
        last = x;
        anchor ??= x;
        const y = projectY(lat);
        this.bounds[0] = Math.min(this.bounds[0], x);
        this.bounds[1] = Math.min(this.bounds[1], y);
        this.bounds[2] = Math.max(this.bounds[2], x);
        this.bounds[3] = Math.max(this.bounds[3], y);
        return [x, y];
      });
    });
    this.fit();
  }
  fit() {
    this.fitted = true;
    if (this.lines.length) {
      const [x1,y1,x2,y2] = this.bounds;
      this.center = [(x1+x2)/2,(y1+y2)/2];
      const width = Math.max(20,this.canvas.clientWidth-86);
      const height = Math.max(20,this.canvas.clientHeight-70);
      this.zoom = Math.max(0, Math.min(18, Math.floor(Math.log2(Math.min(
        width / (256 * Math.max(1e-9,x2-x1)), height / (256 * Math.max(1e-9,y2-y1)))))));
    }
    this.draw();
  }
  zoomBy(step) {
    this.zoom = Math.max(0, Math.min(19, this.zoom + step));
    this.fitted = false;
    this.draw();
  }
  drawTiles(left, top, width, height) {
    const ctx = this.ctx;
    const n = 2 ** this.zoom;
    const visible = new Set();
    for (let x = Math.floor(left/256); x <= Math.floor((left+width)/256); x++) {
      for (let y = Math.max(0,Math.floor(top/256)); y <= Math.min(n-1,Math.floor((top+height)/256)); y++) {
        const key = [this.zoom, ((x%n)+n)%n, y].join('/');
        visible.add(key);
        let tile = this.tiles.get(key);
        if (!tile) {
          tile = new Image();
          this.tiles.set(key, tile);
          tile.onload = () => this.draw();
          tile.onerror = () => {
            if (this.online && this.tiles.has(key)) {
              document.getElementById('coordinates').textContent = 'Cartografía no disponible · trazado local';
            }
          };
          tile.src = 'https://tile.openstreetmap.org/' + key + '.png';
        }
        if (tile.complete && tile.naturalWidth) ctx.drawImage(tile,x*256-left,y*256-top,256,256);
      }
    }
    for (const key of this.tiles.keys()) if (!visible.has(key)) this.tiles.delete(key);
  }
  draw() {
    const c = this.canvas, ctx = this.ctx;
    const w = c.clientWidth, h = c.clientHeight, dpr = window.devicePixelRatio || 1;
    if (!w || !h) return;
    if (c.width !== Math.round(w*dpr) || c.height !== Math.round(h*dpr)) {
      c.width = Math.round(w*dpr); c.height = Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const scale = this.scale(), left = this.center[0]*scale-w/2, top = this.center[1]*scale-h/2;
    ctx.fillStyle = '#e9eee2'; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = '#cfd9c9'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -((left%48+48)%48); x<w; x+=48) {ctx.moveTo(x,0);ctx.lineTo(x,h);}
    for (let y = -((top%48+48)%48); y<h; y+=48) {ctx.moveTo(0,y);ctx.lineTo(w,y);}
    ctx.stroke();
    if (!this.lines.length) return;
    if (this.online) this.drawTiles(left,top,w,h);
    const pixel = p => [p[0]*scale-left,p[1]*scale-top];
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    for (const line of this.lines) {
      line.forEach((p,i) => {const [x,y]=pixel(p); if (i) ctx.lineTo(x,y); else ctx.moveTo(x,y);});
    }
    ctx.strokeStyle = '#fffcf0'; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = '#276850'; ctx.lineWidth = 3.5; ctx.stroke();
    const marker = (point, color, radius) => {
      ctx.beginPath();ctx.arc(...pixel(point),radius,0,Math.PI*2);
      ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fffdf3';ctx.lineWidth=2;ctx.stroke();
    };
    marker(this.lines[0][0],'#2c7457',7.5);
    marker(this.lines.at(-1).at(-1),'#b95635',4.5);
    const perPixel = 40030173.6*Math.cos(latitudeAt(this.center[1])*Math.PI/180)/scale;
    const base = 10 ** Math.floor(Math.log10(90*perPixel));
    const meters = [5,2,1].find(v => v*base <= 90*perPixel)*base;
    ctx.fillStyle = '#fffef8eb';ctx.fillRect(8,h-28,Math.max(57,meters/perPixel+12),23);
    ctx.fillStyle='#244c40';ctx.font='11px sans-serif';
    ctx.fillText(meters>=1000 ? (meters/1000)+' km' : meters+' m',14,h-15);
    ctx.fillRect(14,h-12,meters/perPixel,2);
  }
}
