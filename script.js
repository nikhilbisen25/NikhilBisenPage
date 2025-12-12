// --- 1. SECTOR GENERATION LOGIC ---
        const sectorsSvg = document.getElementById('sectorsSvg');
        const centerX = 400; 
        const centerY = 400;
        
        const radii = {
            inner: { start: 70, end: 150 },
            mid: { start: 150, end: 250 },
            outer: { start: 250, end: 350 }
        };

        function describeArc(x, y, innerRadius, outerRadius, startAngle, endAngle) {
            const start = polarToCartesian(x, y, outerRadius, endAngle);
            const end = polarToCartesian(x, y, outerRadius, startAngle);
            const start2 = polarToCartesian(x, y, innerRadius, endAngle);
            const end2 = polarToCartesian(x, y, innerRadius, startAngle);

            const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

            const d = [
                "M", start.x, start.y, 
                "A", outerRadius, outerRadius, 0, largeArcFlag, 0, end.x, end.y,
                "L", end2.x, end2.y,
                "A", innerRadius, innerRadius, 0, largeArcFlag, 1, start2.x, start2.y,
                "Z"
            ].join(" ");

            return d;
        }

        function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
            const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
            return {
                x: centerX + (radius * Math.cos(angleInRadians)),
                y: centerY + (radius * Math.sin(angleInRadians))
            };
        }

        for (let i = 0; i < 6; i++) {
            const startDeg = i * 60;
            const endDeg = (i + 1) * 60;
            
            const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
            group.classList.add("sector-group");
            group.dataset.index = i; 

            // Use smaller gaps for fuller look
            const pathOuter = document.createElementNS("http://www.w3.org/2000/svg", "path");
            pathOuter.setAttribute("d", describeArc(centerX, centerY, radii.outer.start + 2, radii.outer.end - 2, startDeg + 1, endDeg - 1));
            pathOuter.classList.add("sector-path", "sector-outer");
            group.appendChild(pathOuter);

            const pathMid = document.createElementNS("http://www.w3.org/2000/svg", "path");
            pathMid.setAttribute("d", describeArc(centerX, centerY, radii.mid.start + 2, radii.mid.end - 2, startDeg + 1, endDeg - 1));
            pathMid.classList.add("sector-path", "sector-mid");
            group.appendChild(pathMid);

            const pathInner = document.createElementNS("http://www.w3.org/2000/svg", "path");
            pathInner.setAttribute("d", describeArc(centerX, centerY, radii.inner.start + 2, radii.inner.end - 2, startDeg + 1, endDeg - 1));
            pathInner.classList.add("sector-path", "sector-inner");
            group.appendChild(pathInner);

            sectorsSvg.appendChild(group);
        }

        // --- 2. IMAGE CONFIGURATION ---
        const totalFrames = 11; 
        const frameImages = [];
        for (let i = 1; i <= totalFrames; i++) {
            frameImages.push(`screens/screen${i}.png`);
        }
        const povImage = document.getElementById('povImage');

        // --- 3. PHYSICS & INTERACTION ---
        const orbitSection = document.getElementById('orbitSection');
        const wheel = document.getElementById('wheel');
        const bubbleWrappers = document.querySelectorAll('.tech-bubble-wrapper');

        let isDragging = false;
        let isClick = false; 
        let startAngle = 0;
        let currentRotation = 0;
        let previousRotation = 0;
        let center = { x: 0, y: 0 };
        let velocity = 0.5;
        let animationId;
        let lastTime = 0;
        let dragThreshold = 5; 
        let startPos = { x: 0, y: 0 };

        function getAngle(x, y) {
            const dx = x - center.x;
            const dy = y - center.y;
            return Math.atan2(dy, dx) * (180 / Math.PI);
        }

        function updateCenter() {
            const rect = orbitSection.getBoundingClientRect();
            center = {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2
            };
        }
        window.addEventListener('resize', updateCenter);
        window.addEventListener('scroll', updateCenter);
        updateCenter();

        function animateWheel(time) {
            if (!isDragging) {
                if (Math.abs(velocity) > 0.1) {
                    velocity *= 0.96; 
                } else {
                    velocity = (velocity > 0 ? 0.05 : -0.05); 
                }
                currentRotation += velocity;
            }

            wheel.style.transform = `rotate(${currentRotation}deg)`;

            bubbleWrappers.forEach((wrapper, index) => {
                const initialAngle = index * 60; 
                const bubble = wrapper.querySelector('.tech-bubble');
                bubble.style.transform = `rotate(${-currentRotation - initialAngle}deg)`;
            });

            updatePOV(currentRotation);
            animationId = requestAnimationFrame(animateWheel);
        }

        function updatePOV(rotation) {
            let normalizedRot = rotation % 360;
            if (normalizedRot < 0) normalizedRot += 360;

            const frameIndex = Math.floor(normalizedRot / (360 / totalFrames));
            const safeIndex = Math.min(Math.max(frameIndex, 0), totalFrames - 1);
            
            const newSrc = frameImages[safeIndex];
            if (!povImage.src.endsWith(newSrc)) {
                povImage.src = newSrc;
            }
        }

        animateWheel();

        // --- MOUSE / TOUCH HANDLERS ---
        orbitSection.addEventListener('mousedown', startDrag);
        orbitSection.addEventListener('touchstart', startDrag, {passive: false});

        window.addEventListener('mousemove', drag);
        window.addEventListener('touchmove', drag, {passive: false});

        window.addEventListener('mouseup', endDrag);
        window.addEventListener('touchend', endDrag);

        function startDrag(e) {
            isDragging = true;
            isClick = true; 
            velocity = 0; 
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            
            startPos = { x: clientX, y: clientY };
            updateCenter();
            startAngle = getAngle(clientX, clientY) - currentRotation;
            orbitSection.style.cursor = 'grabbing';
            
            previousRotation = currentRotation;
            lastTime = Date.now();
        }

        function drag(e) {
            if (!isDragging) return;
            
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;

            const dist = Math.hypot(clientX - startPos.x, clientY - startPos.y);
            if (dist > dragThreshold) {
                isClick = false; 
                e.preventDefault();
            }

            const angle = getAngle(clientX, clientY);
            currentRotation = angle - startAngle;
            
            const now = Date.now();
            const dt = now - lastTime;
            if (dt > 0) {
                velocity = (currentRotation - previousRotation); 
                previousRotation = currentRotation;
                lastTime = now;
            }
        }

        function endDrag(e) {
            isDragging = false;
            orbitSection.style.cursor = 'grab';

            if (isClick) {
                const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
                const clientY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
                
                const distFromCenter = Math.hypot(clientX - center.x, clientY - center.y);
                
                // --- STRICT BOUNDS: 70px < click < 350px ---
                if (distFromCenter > 70 && distFromCenter < 350) {
                    let clickAngle = getAngle(clientX, clientY); 
                    
                    let relativeAngle = clickAngle - currentRotation;
                    
                    relativeAngle = relativeAngle % 360;
                    if (relativeAngle < 0) relativeAngle += 360;

                    let svgAngle = relativeAngle + 90;
                    svgAngle = svgAngle % 360;
                    
                    const sectorIndex = Math.floor(svgAngle / 60);
                    
                    triggerSectorAnimation(sectorIndex);
                }
            }
        }

        function triggerSectorAnimation(index) {
            const safeIndex = (index % 6 + 6) % 6; 
            const sector = document.querySelector(`.sector-group[data-index="${safeIndex}"]`);
            
            if (sector) {
                sector.classList.remove('active');
                void sector.getBoundingClientRect(); 
                sector.classList.add('active');

                setTimeout(() => {
                    sector.classList.remove('active');
                }, 1000);
            }
        }

        // --- 4. Core Bubble Interaction ---
        const coreBubble = document.getElementById('coreBubble');
        coreBubble.addEventListener('mousemove', (e) => {
            e.stopPropagation();
            const rect = coreBubble.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            coreBubble.style.setProperty('--x', `${x}px`);
            coreBubble.style.setProperty('--y', `${y}px`);
            coreBubble.style.setProperty('--opacity', '1');
        });
        coreBubble.addEventListener('mouseleave', () => {
            coreBubble.style.setProperty('--opacity', '0');
        });