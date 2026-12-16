import { getShapeGeometry } from '../../../../packages/flow/core/src/shapes';
import avatar from '../../../playground/public/flow-reviewer.svg?raw';
import report from '../../../playground/public/flow-report.svg?raw';

// The site preview runs in a sandboxed srcdoc. Generate its paths and port
// coordinates with the same core function used by Angular and SVG export.
const shapes = ['rectangle', 'circle', 'diamond', 'hexagon'] as const;
const geometry = Object.fromEntries(
  shapes.map((shape) => [
    shape,
    getShapeGeometry({
      id: 'decision',
      position: { x: 0, y: 0 },
      width: 200,
      height: 200,
      data: {},
      appearance: { shape },
      shapePorts: [
        { id: 'in', type: 'target' },
        { id: 'yes', type: 'source' },
        { id: 'no', type: 'source' },
      ],
    }),
  ]),
);

export const shapePreview = `
  const geometry = ${JSON.stringify(geometry)};
  host.innerHTML = \`
    <div class="nfs-bar">
      <strong>Approval · 0.6.5</strong>
      <div class="nfs-bar-left">
        <button class="nfs-btn" data-action="undo">Undo</button>
        <button class="nfs-btn" data-action="redo">Redo</button>
        <button class="nfs-btn" data-action="save">Save</button>
        <button class="nfs-btn" data-action="open">Reopen</button>
      </div>
    </div>
    <div style="margin:auto 0">
      <div class="nfs-bar-left" style="justify-content:center">
        ${shapes.map((shape) => `<button class="nfs-btn" data-shape="${shape}">${shape}</button>`).join('')}
        <input aria-label="Node color" type="color">
        <input aria-label="Node size" type="range" min="140" max="230">
      </div>
      <svg viewBox="0 0 600 330" width="100%" fill="currentColor" font-size="16" text-anchor="middle">
        <g fill="none" stroke="#859ac7" stroke-width="2"><path id="wires"/></g>
        <rect x="10" y="56" width="144" height="218" rx="20" fill="#172039" stroke="#8294ee"/>
        <image x="50" y="73" width="64" height="44" href="data:image/svg+xml,${encodeURIComponent(report)}" aria-label="Sales report"/>
        <text x="82" y="140" fill="white">Q4 report</text>
        <image x="55" y="164" width="54" height="54" href="data:image/svg+xml,${encodeURIComponent(avatar)}" aria-label="Reviewer avatar"/>
        <text x="82" y="245" fill="white">Ana López</text>
        <g id="decision"><path stroke-width="3" fill="#172039"/>
          <circle r="6"/><circle r="6"/><circle r="6"/>
        </g>
        <text x="305" y="170" fill="white">Approve?</text>
        <rect x="459" y="53" width="130" height="60" rx="16" stroke="#35cca0" fill="#133329"/>
        <rect x="459" y="217" width="130" height="60" rx="16" stroke="#ffad55" fill="#402a1b"/>
        <text x="524" y="89" fill="white">Publish</text>
        <text x="524" y="253" fill="white">Revise</text>
      </svg>
      <p role="status" style="text-align:center;font-size:13px"></p>
    </div>\`;
  const find = selector => host.querySelector(selector);
  let state = {shape:'rectangle',color:'#599aff',size:180}, saved;
  const past = [], future = [];
  function render(message) {
    const {shape,color,size} = state;
    const g = geometry[shape], k = size / 200;
    const group = find('#decision');
    group.setAttribute('transform','translate('+(305-size/2)+' '+(165-size/2)+') scale('+k+')');
    group.setAttribute('fill',color);
    group.querySelector('path').setAttribute('d',g.path);
    group.querySelector('path').setAttribute('stroke',color);
    const points = g.anchors.map(({x,y},i)=>{
      const dot = group.querySelectorAll('circle')[i];
      dot.setAttribute('cx',x);
      dot.setAttribute('cy',y);
      return (305+(x-100)*k)+' '+(165+(y-100)*k);
    });
    find('#wires').setAttribute('d','M154 165L'+points[0]+'M'+points[1]+'L459 83M'+points[2]+'L459 247');
    host.querySelectorAll('[data-shape]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shape===shape)));
    find('[type=color]').value=color;
    find('[type=range]').value=size;
    find('[data-action=undo]').disabled=!past.length;
    find('[data-action=redo]').disabled=!future.length;
    find('[data-action=open]').disabled=!saved;
    find('[role=status]').textContent=message || 'Choose a shape, change its color or resize it. Both routes stay connected.';
  }
  function change(patch) {
    past.push(state);
    future.length=0;
    state={...state,...patch};
    render();
  }
  host.onclick = e=>{
    const {shape,action}=e.target.dataset;
    if(shape && shape!==state.shape) change({shape});
    if(action==='undo' && past.length){future.push(state);state=past.pop();render()}
    if(action==='redo' && future.length){past.push(state);state=future.pop();render()}
    if(action==='save'){saved=JSON.stringify(state);render('Saved in this preview until it closes.')}
    if(action==='open' && saved) change(JSON.parse(saved));
  };
  find('[type=color]').onchange=e=>change({color:e.target.value});
  find('[type=range]').onchange=e=>change({size:Number(e.target.value)});
  render();
`;
