 // --- SECTOR GENERATION LOGIC ---
        const sectorsSvg = document.getElementById('sectorsSvg');
        const centerX = 400, centerY = 400;
        const radii = { inner: {s:70, e:150}, mid: {s:150, e:250}, outer: {s:250, e:350} };

        function describeArc(x, y, innerR, outerR, startAngle, endAngle) {
            const start = polarToCartesian(x, y, outerR, endAngle);
            const end = polarToCartesian(x, y, outerR, startAngle);
            const start2 = polarToCartesian(x, y, innerR, endAngle);
            const end2 = polarToCartesian(x, y, innerR, startAngle);
            const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
            return ["M", start.x, start.y, "A", outerR, outerR, 0, largeArc, 0, end.x, end.y, "L", end2.x, end2.y, "A", innerR, innerR, 0, largeArc, 1, start2.x, start2.y, "Z"].join(" ");
        }

        function polarToCartesian(cx, cy, r, deg) {
            const rad = (deg - 90) * Math.PI / 180.0;
            return { x: cx + (r * Math.cos(rad)), y: cy + (r * Math.sin(rad)) };
        }

        for (let i = 0; i < 6; i++) {
            const sDeg = i * 60, eDeg = (i + 1) * 60;
            const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
            group.classList.add("sector-group"); group.dataset.index = i;

            ['outer', 'mid', 'inner'].forEach(layer => {
                const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
                path.setAttribute("d", describeArc(centerX, centerY, radii[layer].s + 2, radii[layer].e - 2, sDeg + 1, eDeg - 1));
                path.classList.add("sector-path", `sector-${layer}`);
                group.appendChild(path);
            });
            sectorsSvg.appendChild(group);
        }

        // --- INTERACTION LOGIC ---
        const orbitSection = document.getElementById('orbitSection');
        const wheel = document.getElementById('wheel');
        const bubbles = document.querySelectorAll('.tech-bubble-wrapper');
        const povImage = document.getElementById('povImage');
        
        let state = { dragging: false, startAngle: 0, currentRot: 0, velocity: 0.5, center: {x:0, y:0} };

        // Images 1-36
        const frames = Array.from({length: 36}, (_, i) => `screens/screen${i+1}.png`);

        function updateCenter() {
            const r = orbitSection.getBoundingClientRect();
            state.center = { x: r.left + r.width/2, y: r.top + r.height/2 };
        }
        window.onresize = updateCenter; updateCenter();

        function getAngle(x, y) { return Math.atan2(y - state.center.y, x - state.center.x) * (180 / Math.PI); }

        function animate() {
            if (!state.dragging) {
                state.velocity *= Math.abs(state.velocity) > 0.1 ? 0.96 : 1;
                if (Math.abs(state.velocity) < 0.1) state.velocity = state.velocity > 0 ? 0.05 : -0.05;
                state.currentRot += state.velocity;
            }
            wheel.style.transform = `rotate(${state.currentRot}deg)`;
            bubbles.forEach((b, i) => {
                b.querySelector('.tech-bubble').style.transform = `rotate(${-state.currentRot - (i*60)}deg)`;
            });
            
            // Update POV
            let idx = Math.floor(((state.currentRot % 360 + 360) % 360) / 10);
            let src = frames[Math.min(idx, 35)];
            if(!povImage.src.endsWith(src)) povImage.src = src;

            requestAnimationFrame(animate);
        }
        animate();

        // Drag Handlers
        const startDrag = (e) => {
            state.dragging = true; state.velocity = 0;
            const x = e.touches ? e.touches[0].clientX : e.clientX;
            const y = e.touches ? e.touches[0].clientY : e.clientY;
            updateCenter();
            state.startAngle = getAngle(x, y) - state.currentRot;
            orbitSection.style.cursor = 'grabbing';
        }
        
        const doDrag = (e) => {
            if (!state.dragging) return;
            e.preventDefault();
            const x = e.touches ? e.touches[0].clientX : e.clientX;
            const y = e.touches ? e.touches[0].clientY : e.clientY;
            const angle = getAngle(x, y);
            let prev = state.currentRot;
            state.currentRot = angle - state.startAngle;
            state.velocity = state.currentRot - prev;
        }

        const endDrag = (e) => {
            state.dragging = false; orbitSection.style.cursor = 'grab';
            // Click detection logic for sectors
            const x = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
            const y = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
            const dist = Math.hypot(x - state.center.x, y - state.center.y);
            
            // Strict bounds: between 70px and 350px
            if (Math.abs(state.velocity) < 2 && dist > 70 && dist < 350) {
                let angle = (getAngle(x, y) - state.currentRot % 360 + 360 + 90) % 360;
                let idx = Math.floor(angle / 60);
                triggerSector(idx);
            }
        }

        function triggerSector(idx) {
            const el = document.querySelector(`.sector-group[data-index="${idx}"]`);
            if(el) {
                el.classList.remove('active');
                void el.getBoundingClientRect();
                el.classList.add('active');
                setTimeout(() => el.classList.remove('active'), 1000);
            }
        }

        orbitSection.addEventListener('mousedown', startDrag);
        orbitSection.addEventListener('touchstart', startDrag, {passive:false});
        window.addEventListener('mousemove', doDrag);
        window.addEventListener('touchmove', doDrag, {passive:false});
        window.addEventListener('mouseup', endDrag);
        window.addEventListener('touchend', endDrag);

        // Core Interaction
        const core = document.getElementById('coreBubble');
        core.onmousemove = (e) => {
            const r = core.getBoundingClientRect();
            core.style.setProperty('--x', (e.clientX - r.left)+'px');
            core.style.setProperty('--y', (e.clientY - r.top)+'px');
            core.style.setProperty('--opacity', 1);
        };
        core.onmouseleave = () => core.style.setProperty('--opacity', 0);
        
        // Contact Form Logic
        document.getElementById('contactForm').addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Thank you for connecting! I will get back to you soon.');
            e.target.reset();
        });