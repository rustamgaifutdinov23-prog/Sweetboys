    // ========== ОБНОВЛЁННОЕ ОРУЖИЕ С ОГРАНИЧЕНИЕМ РАДИУСА ==========
    function updateWeapons(delta) {
        if(isPaused) return;
        let dmgBonus = 1 + (player.strength-5)*0.20;
        let atkSpeedBonus = 1 + (player.agility-5)*0.04;
        let areaBonus = Math.min(2.0, player.areaBonus || 1);
        let critChance = 0.05 + (player.luck-5)*0.20;
        let armor = player.armor || 0;
        
        for(let [id, w] of activeWeaponsMap) {
            let baseDmg = w.damage;
            if(w.id === "ring" && w.count > 1) {
                let multiplier = 1 + (w.count-1) * (w.damageMultiplierPerStack || 0.5);
                baseDmg = w.damage * multiplier;
            } else if(w.id === "lightning" && w.count > 1) {
                let multiplier = 1 + (w.count-1) * (w.damageMultiplierPerStack || 0.2);
                baseDmg = w.damage * multiplier;
            }
            let finalDmg = baseDmg * dmgBonus;
            let nearest = getNearestEnemy();
            let knockbackForce = w.knockback !== undefined ? w.knockback : 1.0;
            
            if(w.id === "daggers") {
                w.angle = (w.angle || 0) + 5.5 * delta * atkSpeedBonus;
                let radius = Math.min(150, 52 * areaBonus);
                for(let i=0;i<w.count;i++) {
                    let ang = w.angle + (Math.PI*2/w.count)*i;
                    let wx = player.x + Math.cos(ang)*radius;
                    let wy = player.y + Math.sin(ang)*radius;
                    for(let j=0;j<enemies.length;j++) {
                        let e = enemies[j];
                        if(Math.hypot(wx-e.x, wy-e.y) < e.radius+6) {
                            let crit = Math.random()<critChance?1.5:1;
                            let dmg = finalDmg * crit * (1 - armor);
                            e.hp -= dmg;
                            if(e.hp<=0) { killEnemy(e); j--; }
                            else { applyKnockback(e, knockbackForce); }
                            break;
                        }
                    }
                }
            }
            else if(w.id === "bow") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus && enemies.length>0 && nearest) {
                    w.cooldown = 0;
                    let ang = Math.atan2(nearest.y-player.y, nearest.x-player.x);
                    for(let i=0;i<w.count;i++) {
                        let spread = (i - (w.count-1)/2) * 0.2;
                        let angle = ang + spread;
                        projectiles.push({ type:"arrow", x:player.x,y:player.y, vx:Math.cos(angle)*420, vy:Math.sin(angle)*420, life:1.2, dmg:finalDmg*1.1, knockback: knockbackForce });
                    }
                }
            }
            else if(w.id === "staff") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus && enemies.length>0 && nearest) {
                    w.cooldown = 0;
                    let ang = Math.atan2(nearest.y-player.y, nearest.x-player.x);
                    for(let i=0;i<w.count;i++) {
                        let spread = (i - (w.count-1)/2) * 0.15;
                        let angle = ang + spread;
                        projectiles.push({ type:"staff", x:player.x,y:player.y, vx:Math.cos(angle)*380, vy:Math.sin(angle)*380, life:1.3, dmg:finalDmg*1.2, knockback: knockbackForce });
                    }
                }
            }
            else if(w.id === "cross") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus) {
                    w.cooldown = 0;
                    for(let i=0;i<w.count;i++) {
                        let ang = (Math.PI*2/w.count)*i + Date.now()*0.005;
                        projectiles.push({ type:"cross", x:player.x,y:player.y, vx:Math.cos(ang)*320, vy:Math.sin(ang)*320, life:1.6, dmg:finalDmg*1.25, knockback: knockbackForce });
                    }
                }
            }
            else if(w.id === "ring") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus) {
                    w.cooldown = 0;
                    let radius = Math.min(300, 40 * areaBonus * (1 + (w.count-1) * (w.radiusMultiplierPerStack || 0.1)));
                    let maxRadius = Math.min(300, 170 * areaBonus * (1 + (w.count-1) * (w.radiusMultiplierPerStack || 0.1)));
                    projectiles.push({ type:"ring", x:player.x,y:player.y, radius:radius, maxRadius:maxRadius, life:1.0, dmg:finalDmg*1.5, knockback: knockbackForce });
                }
            }
            else if(w.id === "lightning") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus && enemies.length>0) {
                    w.cooldown = 0;
                    let sorted = [...enemies].sort((a,b)=>Math.hypot(a.x-player.x, a.y-player.y) - Math.hypot(b.x-player.x, b.y-player.y));
                    let hits = Math.min(10, w.count);
                    for(let k=0; k<hits; k++) {
                        let target = sorted[k];
                        let crit = Math.random()<critChance?1.5:1;
                        let dmg = finalDmg * 1.6 * crit * (1 - armor);
                        target.hp -= dmg;
                        if(target.hp<=0) killEnemy(target);
                        else applyKnockback(target, knockbackForce);
                        projectiles.push({ type:"lightning_effect", x:player.x,y:player.y, tx:target.x, ty:target.y, life:0.15 });
                    }
                }
            }
            else if(w.id === "axe") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus && enemies.length>0 && nearest) {
                    w.cooldown = 0;
                    w.angle = (w.angle||0) + 0.8;
                    let ang = Math.atan2(nearest.y-player.y, nearest.x-player.x);
                    for(let i=0;i<w.count;i++) {
                        let spread = (i - (w.count-1)/2) * 0.2;
                        let angle = ang + spread;
                        projectiles.push({ type:"axe", x:player.x,y:player.y, vx:Math.cos(angle)*300, vy:Math.sin(angle)*300, life:1.2, dmg:finalDmg*1.3, gravity:180, knockback: knockbackForce });
                    }
                }
            }
            else if(w.id === "book") {
                w.angle = (w.angle||0) + 4.5 * delta * atkSpeedBonus;
                let radius = Math.min(150, 58 * areaBonus);
                for(let i=0;i<w.count;i++) {
                    let ang = w.angle + (Math.PI*2/w.count)*i;
                    let wx = player.x + Math.cos(ang)*radius;
                    let wy = player.y + Math.sin(ang)*radius;
                    for(let j=0;j<enemies.length;j++) {
                        let e = enemies[j];
                        if(Math.hypot(wx-e.x, wy-e.y) < e.radius+7) {
                            let crit = Math.random()<critChance?1.5:1;
                            let dmg = finalDmg * 1.1 * crit * (1 - armor);
                            e.hp -= dmg;
                            if(e.hp<=0) { killEnemy(e); j--; }
                            else { applyKnockback(e, knockbackForce); }
                            break;
                        }
                    }
                }
            }
        }
    }
    
    function updateProjectiles(delta) {
        if(isPaused) return;
        for(let i=0;i<projectiles.length;i++) {
            let p = projectiles[i];
            if(!p || typeof p.x !== 'number') continue;
            if(p.type === "ring") {
                p.radius = Math.min(p.maxRadius, p.radius + 130*delta);
                for(let e of enemies) {
                    if(Math.hypot(e.x-p.x, e.y-p.y) < p.radius+7) {
                        let dmg = p.dmg * delta * 2.8;
                        e.hp -= dmg;
                        if(e.hp<=0) killEnemy(e);
                        else if(p.knockback) applyKnockback(e, p.knockback * 0.5);
                    }
                }
                p.life -= delta;
            } else {
                p.x += p.vx * delta;
                p.y += p.vy * delta;
                p.life -= delta;
                let hit = false;
                for(let j=0;j<enemies.length;j++) {
                    let e = enemies[j];
                    if(Math.hypot(p.x-e.x, p.y-e.y) < e.radius+6) {
                        e.hp -= p.dmg;
                        if(e.hp<=0) killEnemy(e);
                        else if(p.knockback) applyKnockback(e, p.knockback);
                        projectiles.splice(i,1);
                        i--;
                        hit = true;
                        break;
                    }
                }
                if(hit) continue;
            }
            if(p.life <= 0) {
                projectiles.splice(i,1);
                i--;
            }
        }
    }
    
    function updateWeaponsFinalBoss(delta) {
        if(!finalBoss) return;
        let dmgBonus = 1 + (player.strength-5)*0.20;
        let atkSpeedBonus = 1 + (player.agility-5)*0.04;
        let areaBonus = Math.min(2.0, player.areaBonus || 1);
        let critChance = 0.05 + (player.luck-5)*0.20;
        let armor = player.armor || 0;
        
        for(let [id, w] of activeWeaponsMap) {
            let baseDmg = w.damage;
            if(w.id === "ring" && w.count > 1) {
                let multiplier = 1 + (w.count-1) * (w.damageMultiplierPerStack || 0.5);
                baseDmg = w.damage * multiplier;
            } else if(w.id === "lightning" && w.count > 1) {
                let multiplier = 1 + (w.count-1) * (w.damageMultiplierPerStack || 0.2);
                baseDmg = w.damage * multiplier;
            }
            let finalDmg = baseDmg * dmgBonus;
            
            if(w.id === "daggers") {
                w.angle = (w.angle || 0) + 5.5 * delta * atkSpeedBonus;
                let radius = Math.min(150, 52 * areaBonus);
                for(let i=0;i<w.count;i++) {
                    let ang = w.angle + (Math.PI*2/w.count)*i;
                    let wx = player.x + Math.cos(ang)*radius;
                    let wy = player.y + Math.sin(ang)*radius;
                    if(Math.hypot(wx-finalBoss.x, wy-finalBoss.y) < finalBoss.radius+6) {
                        let crit = Math.random()<critChance?1.5:1;
                        finalBoss.hp -= finalDmg * crit * (1 - armor);
                        updateFinalBossHealthBar();
                        break;
                    }
                }
            }
            else if(w.id === "bow") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus) {
                    w.cooldown = 0;
                    let ang = Math.atan2(finalBoss.y-player.y, finalBoss.x-player.x);
                    for(let i=0;i<w.count;i++) {
                        let spread = (i - (w.count-1)/2) * 0.2;
                        let angle = ang + spread;
                        projectiles.push({ type:"arrow", x:player.x,y:player.y, vx:Math.cos(angle)*420, vy:Math.sin(angle)*420, life:1.2, dmg:finalDmg*1.1 });
                    }
                }
            }
            else if(w.id === "staff") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus) {
                    w.cooldown = 0;
                    let ang = Math.atan2(finalBoss.y-player.y, finalBoss.x-player.x);
                    for(let i=0;i<w.count;i++) {
                        let spread = (i - (w.count-1)/2) * 0.15;
                        let angle = ang + spread;
                        projectiles.push({ type:"staff", x:player.x,y:player.y, vx:Math.cos(angle)*380, vy:Math.sin(angle)*380, life:1.3, dmg:finalDmg*1.2 });
                    }
                }
            }
            else if(w.id === "cross") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus) {
                    w.cooldown = 0;
                    for(let i=0;i<w.count;i++) {
                        let ang = (Math.PI*2/w.count)*i + Date.now()*0.005;
                        projectiles.push({ type:"cross", x:player.x,y:player.y, vx:Math.cos(ang)*320, vy:Math.sin(ang)*320, life:1.6, dmg:finalDmg*1.25 });
                    }
                }
            }
            else if(w.id === "ring") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus) {
                    w.cooldown = 0;
                    let radius = Math.min(300, 40 * areaBonus * (1 + (w.count-1) * (w.radiusMultiplierPerStack || 0.1)));
                    let maxRadius = Math.min(300, 170 * areaBonus * (1 + (w.count-1) * (w.radiusMultiplierPerStack || 0.1)));
                    projectiles.push({ type:"ring", x:player.x,y:player.y, radius:radius, maxRadius:maxRadius, life:1.0, dmg:finalDmg*1.5 });
                }
            }
            else if(w.id === "lightning") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus) {
                    w.cooldown = 0;
                    let crit = Math.random()<critChance?1.5:1;
                    finalBoss.hp -= finalDmg * 1.6 * crit * (1 - armor);
                    updateFinalBossHealthBar();
                    projectiles.push({ type:"lightning_effect", x:player.x,y:player.y, tx:finalBoss.x, ty:finalBoss.y, life:0.15 });
                }
            }
            else if(w.id === "axe") {
                w.cooldown = (w.cooldown||0) + delta;
                if(w.cooldown >= w.baseCooldown / atkSpeedBonus) {
                    w.cooldown = 0;
                    let ang = Math.atan2(finalBoss.y-player.y, finalBoss.x-player.x);
                    for(let i=0;i<w.count;i++) {
                        let spread = (i - (w.count-1)/2) * 0.2;
                        let angle = ang + spread;
                        projectiles.push({ type:"axe", x:player.x,y:player.y, vx:Math.cos(angle)*300, vy:Math.sin(angle)*300, life:1.2, dmg:finalDmg*1.3, gravity:180 });
                    }
                }
            }
            else if(w.id === "book") {
                w.angle = (w.angle||0) + 4.5 * delta * atkSpeedBonus;
                let radius = Math.min(150, 58 * areaBonus);
                for(let i=0;i<w.count;i++) {
                    let ang = w.angle + (Math.PI*2/w.count)*i;
                    let wx = player.x + Math.cos(ang)*radius;
                    let wy = player.y + Math.sin(ang)*radius;
                    if(Math.hypot(wx-finalBoss.x, wy-finalBoss.y) < finalBoss.radius+7) {
                        let crit = Math.random()<critChance?1.5:1;
                        finalBoss.hp -= finalDmg * 1.1 * crit * (1 - armor);
                        updateFinalBossHealthBar();
                        break;
                    }
                }
            }
        }
    }
    
    function updateProjectilesFinalBoss(delta) {
        for(let i=0;i<projectiles.length;i++) {
            let p = projectiles[i];
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            p.life -= delta;
            
            if(p.type === "ring") {
                p.radius = Math.min(p.maxRadius, p.radius + 130*delta);
                if(Math.hypot(finalBoss.x-p.x, finalBoss.y-p.y) < p.radius+7) {
                    finalBoss.hp -= p.dmg * delta * 2.8;
                    updateFinalBossHealthBar();
                }
            } else {
                if(Math.hypot(p.x-finalBoss.x, p.y-finalBoss.y) < finalBoss.radius+8) {
                    finalBoss.hp -= p.dmg;
                    updateFinalBossHealthBar();
                    projectiles.splice(i,1);
                    i--;
                    continue;
                }
            }
            if(p.life <= 0) {
                projectiles.splice(i,1);
                i--;
            }
        }
    }
    
    // ========== ДВИЖЕНИЕ И ПРОЧЕЕ ==========
    function updateMovement(delta) {
        if(isPaused) return;
        let mx=0, my=0;
        if(keys.a || keys.ArrowLeft) mx=-1;
        if(keys.d || keys.ArrowRight) mx=1;
        if(keys.w || keys.ArrowUp) my=-1;
        if(keys.s || keys.ArrowDown) my=1;
        if(mx!==0 || my!==0) {
            let len = Math.hypot(mx,my);
            mx/=len; my/=len;
            let spd = player.speed * delta;
            let nx = player.x + mx*spd;
            let ny = player.y + my*spd;
            player.x = Math.min(Math.max(nx, player.radius), WORLD_W - player.radius);
            player.y = Math.min(Math.max(ny, player.radius), WORLD_H - player.radius);
            player.direction = { x:mx, y:my };
        } else player.direction = { x:0, y:0 };
    }
    
    function updateEnemies(delta) {
        if(isPaused) return;
        for(let i=0;i<enemies.length;i++) {
            let e = enemies[i];
            let dx = player.x - e.x, dy = player.y - e.y;
            let dist = Math.hypot(dx,dy);
            if(dist>0.5) {
                let move = Math.min(e.speed*delta, dist-2);
                e.x += (dx/dist)*move;
                e.y += (dy/dist)*move;
            }
            if(dist < player.radius + e.radius) {
                let dmg = e.dmg * (1 - player.armor);
                player.hp -= dmg;
                enemies.splice(i,1);
                i--;
                if(player.hp<=0) gameActive=false;
            }
        }
    }
    
    function updateXP(delta) {
        if(isPaused) return;
        let magnetRange = 100 + player.intelligence*10;
        for(let i=0;i<xpGems.length;i++) {
            let g = xpGems[i];
            g.life -= delta;
            if(g.life <= 0) { xpGems.splice(i,1); i--; continue; }
            let dx = player.x - g.x, dy = player.y - g.y;
            let dist = Math.hypot(dx,dy);
            if(dist < magnetRange && dist>2) {
                let move = Math.min(280*delta, dist-1);
                g.x += (dx/dist)*move;
                g.y += (dy/dist)*move;
            }
            if(dist < player.radius+8) {
                player.exp += g.value;
                xpGems.splice(i,1);
                i--;
                let needed = getExpNeeded(player.level);
                while(player.exp >= needed && player.level < MAX_PLAYER_LEVEL) {
                    player.exp -= needed;
                    player.level++;
                    needed = getExpNeeded(player.level);
                    pendingLevelUps++;
                }
                player.expNeeded = needed;
                if(player.level >= MAX_PLAYER_LEVEL && player.exp >= player.expNeeded) {
                    player.exp = player.expNeeded - 1;
                }
            }
        }
        if(pendingLevelUps > 0 && !isPaused && gameActive && player.level < MAX_PLAYER_LEVEL) {
            isPaused = true;
            openUpgradeChoice();
        }
    }
    
    function updateChests() {
        if(isPaused) return;
        for(let i=0;i<chests.length;i++) {
            let c = chests[i];
            if(Math.hypot(player.x-c.x, player.y-c.y) < player.radius+12) {
                chests.splice(i,1);
                if(player.level < MAX_PLAYER_LEVEL) {
                    isPaused = true;
                    openUpgradeChoice();
                }
                i--;
            }
        }
    }
    
    function updateParticles(delta) {
        if(isPaused) return;
        for(let i=0;i<particles.length;i++) {
            let p = particles[i];
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            p.life -= delta;
            if(p.life <= 0) { particles.splice(i,1); i--; }
        }
    }
    
    function openUpgradeChoice() {
        if(!gameActive || player.level >= MAX_PLAYER_LEVEL) {
            isPaused = false;
            pendingLevelUps = 0;
            return;
        }
        
        let possibleChoices = [];
        for(let [id, w] of activeWeaponsMap) {
            if(w.count < MAX_WEAPON_STACK) {
                possibleChoices.push({
                    type: "weapon_upgrade",
                    name: `🔪 ${w.name} +1`,
                    desc: `Увеличить мощность (${w.count}/${MAX_WEAPON_STACK})`,
                    apply: () => { w.count++; }
                });
            }
        }
        if(activeWeaponsMap.size < MAX_WEAPON_TYPES) {
            let availableNewWeapons = allWeapons.filter(w => !activeWeaponsMap.has(w.id));
            for(let w of availableNewWeapons) {
                possibleChoices.push({
                    type: "new_weapon",
                    name: `⚔️ ${w.name}`,
                    desc: `Новое оружие (${activeWeaponsMap.size+1}/${MAX_WEAPON_TYPES})`,
                    apply: () => {
                        activeWeaponsMap.set(w.id, {
                            ...w,
                            count: w.startCount || 1,
                            angle: 0,
                            cooldown: 0,
                            damage: w.baseDamage
                        });
                    }
                });
            }
        }
        for(let s of activeSkills) {
            if(s.stack < MAX_SKILL_STACK) {
                possibleChoices.push({
                    type: "skill_upgrade",
                    name: `✨ ${s.name} +1`,
                    desc: `Улучшить (${s.stack}/${MAX_SKILL_STACK})`,
                    apply: () => {
                        s.stack++;
                        s.apply(player);
                    }
                });
            }
        }
        if(activeSkills.length < MAX_SKILL_TYPES) {
            let currentSkillNames = activeSkills.map(s => s.name);
            let availableNewSkills = allSkills.filter(s => !currentSkillNames.includes(s.name));
            for(let s of availableNewSkills) {
                possibleChoices.push({
                    type: "new_skill",
                    name: `✨ ${s.name}`,
                    desc: `Новый скил (${activeSkills.length+1}/${MAX_SKILL_TYPES})`,
                    apply: () => {
                        activeSkills.push({ ...s, stack: 1 });
                        s.apply(player);
                    }
                });
            }
        }
        for(let i=possibleChoices.length-1;i>0;i--) {
            let j = Math.floor(Math.random()*(i+1));
            [possibleChoices[i], possibleChoices[j]] = [possibleChoices[j], possibleChoices[i]];
        }
        let choices = possibleChoices.slice(0, 3);
        while(choices.length < 3 && possibleChoices.length > 0) {
            choices.push(possibleChoices[choices.length % possibleChoices.length]);
        }
        showUpgradeMenu(choices);
    }
    
    function showUpgradeMenu(items) {
        let overlay = document.getElementById("menuOverlay");
        let panel = document.createElement("div");
        panel.className = "menu-panel";
        panel.innerHTML = `<h3>📖 ВЫБЕРИ УЛУЧШЕНИЕ (Ур.${player.level}/${MAX_PLAYER_LEVEL})</h3>
        <div class="skill-choice" id="upgradeDiv"></div>
        <p style="font-size:10px; margin-top:10px; color:#aaa;">⭐ Осталось наград: ${pendingLevelUps} | 🎯 Скилов: ${activeSkills.length}/${MAX_SKILL_TYPES} | ⚔️ Оружия: ${activeWeaponsMap.size}/${MAX_WEAPON_TYPES}</p>`;
        overlay.innerHTML = "";
        overlay.appendChild(panel);
        let container = panel.querySelector("#upgradeDiv");
        
        for(let item of items) {
            let btn = document.createElement("div");
            btn.className = "skill-btn";
            if(item.type === "new_weapon" || item.type === "weapon_upgrade") btn.classList.add("weapon-btn");
            btn.innerHTML = `<strong>${item.name}</strong><br><span class="skill-desc">${item.desc}</span>`;
            btn.onclick = () => {
                item.apply();
                for(let i=0;i<25 && particles.length<MAX_PARTICLES;i++) {
                    particles.push({ x:player.x, y:player.y, life:0.5, vx:(Math.random()-0.5)*100, vy:(Math.random()-0.5)*100, color: item.type.includes("weapon") ? "#88aaff" : "#ffaa66" });
                }
                completeLevelUp();
            };
            container.appendChild(btn);
        }
        overlay.style.display = "flex";
    }
    
    function completeLevelUp() {
        pendingLevelUps--;
        if(pendingLevelUps > 0 && player.level < MAX_PLAYER_LEVEL) {
            openUpgradeChoice();
        } else {
            isPaused = false;
            document.getElementById("menuOverlay").innerHTML = "";
            document.getElementById("menuOverlay").style.display = "none";
            canvas.focus();
        }
    }
    
    let _lastFrameTime = 0;
    
    function updateGame(delta) {
        if(!gameActive) return;
        
        if(gamePhase === "normal") {
            updateMovement(delta);
            player.regenTimer += delta;
            if(player.regenTimer >= 1) {
                player.regenTimer = 0;
                player.hp = Math.min(player.maxHp, player.hp + 1 + (player.vitality-5)*0.2);
            }
            waveTimer += delta;
            if(waveTimer >= waveDuration) {
                waveTimer = 0;
                currentWave++;
                let container = document.querySelector('.game-container');
                if(container) {
                    let ann = document.createElement('div');
                    ann.className = 'wave-announce';
                    ann.innerText = `🌊 ВОЛНА ${currentWave} | +20% силы`;
                    container.appendChild(ann);
                    setTimeout(()=>ann.remove(),1000);
                }
            }
            bossTimer += delta;
            let timeToBoss = bossCooldown - bossTimer;
            let bossWarningDiv = document.getElementById("bossWarning");
            if(timeToBoss <= 10 && timeToBoss > 0 && !bossWarningActive && !bossSpawned) {
                bossWarningActive = true;
                bossWarningDiv.style.display = "block";
                let container = document.querySelector('.game-container');
                if(container) {
                    let warn = document.createElement('div');
                    warn.className = 'wave-announce';
                    warn.innerText = `⚠️ БОСС ЧЕРЕЗ ${Math.ceil(timeToBoss)} СЕК! ⚠️`;
                    container.appendChild(warn);
                    setTimeout(()=>warn.remove(),2000);
                }
            }
            if(timeToBoss > 10) { bossWarningActive=false; bossWarningDiv.style.display="none"; }
            if(timeToBoss <= 0 && !bossSpawned && currentWave>1) {
                bossSpawned = true;
                bossWarningDiv.style.display="none";
                let bossStats = getEnemyForWave(currentWave);
                let boss = {
                    x:0,y:0, 
                    hp: Math.floor(bossStats.hp * 10),
                    maxHp: Math.floor(bossStats.hp * 10),
                    radius: bossStats.radius + 12,
                    speed: bossStats.speed * 0.65,
                    dmg: Math.floor(bossStats.dmg * 3),
                    color: "#FF44AA",
                    icon: "👑",
                    isBoss: true,
                    isElite: false
                };
                let side = Math.floor(Math.random()*4);
                if(side===0) { boss.x = Math.random()*WORLD_W; boss.y = -100; }
                else if(side===1) { boss.x = WORLD_W+100; boss.y = Math.random()*WORLD_H; }
                else if(side===2) { boss.x = Math.random()*WORLD_W; boss.y = WORLD_H+100; }
                else { boss.x = -100; boss.y = Math.random()*WORLD_H; }
                enemies.push(boss);
                bossTimer = 0;
                setTimeout(()=>{ bossSpawned=false; },500);
                let container = document.querySelector('.game-container');
                if(container) {
                    let ann = document.createElement('div');
                    ann.className = 'wave-announce';
                    ann.innerText = '👑 БОСС (x10 HP) ПОЯВИЛСЯ! 👑';
                    container.appendChild(ann);
                    setTimeout(()=>ann.remove(),2000);
                }
            }
            let spawnDelay = Math.max(0.28, 0.6 - currentWave * 0.01);
            if(Math.random() < delta/spawnDelay && enemies.length < MAX_ENEMIES && !isPaused) {
                let spawnCount = Math.min(4, 1 + Math.floor(currentWave / 8));
                for(let s=0; s<spawnCount && enemies.length < MAX_ENEMIES; s++) {
                    spawnEnemy();
                }
            }
            updateEnemies(delta);
            updateWeapons(delta);
            updateProjectiles(delta);
            updateXP(delta);
            updateChests();
            updateParticles(delta);
            if(gameTime >= GAME_DURATION && gamePhase === "normal") {
                gamePhase = "finalBoss";
                spawnFinalBoss();
                return;
            }
        } else if(gamePhase === "finalBoss") {
            if(!finalBoss) return;
            updateMovement(delta);
            player.regenTimer += delta;
            if(player.regenTimer >= 1) {
                player.regenTimer = 0;
                player.hp = Math.min(player.maxHp, player.hp + 1 + (player.vitality-5)*0.2);
            }
            updateWeaponsFinalBoss(delta);
            updateProjectilesFinalBoss(delta);
            updateFinalBoss(delta);
            updateParticles(delta);
        }
        if(player.hp <= 0) {
            gameActive = false;
            showEnd(false);
        }
    }
    
    function showEnd(isWin) {
        let overlay = document.getElementById("menuOverlay");
        let weaponList = Array.from(activeWeaponsMap.values()).map(w => `${w.name} x${w.count}`).join(", ");
        let skillList = activeSkills.map(s => `${s.name} x${s.stack}`).join(", ");
        overlay.innerHTML = `<div class="menu-panel"><h2>${isWin?"✨ ПОБЕДА! ✨":"💀 ПОРАЖЕНИЕ 💀"}</h2>
        <p>Время: ${Math.floor(gameTime/60)}:${Math.floor(gameTime%60).toString().padStart(2,'0')}/15:00</p>
        <p>Убито: ${player.kills}</p>
        <p>Элитных: ${player.eliteKills}</p>
        <p>Боссов: ${player.bossKills}</p>
        <p>Волна: ${currentWave}</p>
        <p>Уровень: ${player.level}/${MAX_PLAYER_LEVEL}</p>
        <p>Оружие (${activeWeaponsMap.size}/${MAX_WEAPON_TYPES}): ${weaponList || "нет"}</p>
        <p>Скилы (${activeSkills.length}/${MAX_SKILL_TYPES}): ${skillList || "нет"}</p>
        <button id="restartBtn">ИГРАТЬ СНОВА</button></div>`;
        overlay.style.display = "flex";
        document.getElementById("restartBtn").onclick = () => location.reload();
    }
    
    // ========== РЕНДЕРИНГ ==========
    function drawBackground() {
        ctx.fillStyle = "#0f1219";
        ctx.fillRect(0,0,WORLD_W,WORLD_H);
        const grid=80;
        const sx=Math.floor(camera.x/grid)*grid;
        const sy=Math.floor(camera.y/grid)*grid;
        ctx.beginPath();
        ctx.strokeStyle="#2a3a4a";
        ctx.lineWidth=1;
        for(let x=sx; x<camera.x+canvas.width+grid; x+=grid){
            ctx.beginPath(); ctx.moveTo(x,sy); ctx.lineTo(x,sy+canvas.height+grid); ctx.stroke();
        }
        for(let y=sy; y<camera.y+canvas.height+grid; y+=grid){
            ctx.beginPath(); ctx.moveTo(sx,y); ctx.lineTo(sx+canvas.width+grid,y); ctx.stroke();
        }
    }
    
    function drawEnemy(e){
        ctx.beginPath();
        ctx.arc(e.x,e.y,e.radius,0,Math.PI*2);
        ctx.fillStyle=e.color;
        ctx.fill();
        ctx.fillStyle="#fff";
        ctx.beginPath(); ctx.arc(e.x-e.radius*0.3,e.y-e.radius*0.2,e.radius*0.18,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+e.radius*0.3,e.y-e.radius*0.2,e.radius*0.18,0,Math.PI*2); ctx.fill();
        ctx.fillStyle="#000";
        ctx.beginPath(); ctx.arc(e.x-e.radius*0.3,e.y-e.radius*0.25,e.radius*0.1,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x+e.radius*0.3,e.y-e.radius*0.25,e.radius*0.1,0,Math.PI*2); ctx.fill();
        let hpPercent=e.hp/e.maxHp;
        ctx.fillStyle="#a33";
        ctx.fillRect(e.x-e.radius,e.y-e.radius-8,e.radius*2,4);
        ctx.fillStyle=e.isBoss?"#f66":(e.isElite?"#fa6":"#3f3");
        ctx.fillRect(e.x-e.radius,e.y-e.radius-8,e.radius*2*hpPercent,4);
        ctx.font=`${Math.floor(e.radius*0.6)}px monospace`;
        ctx.fillStyle="#fff";
        ctx.fillText(e.icon,e.x-8,e.y-12);
        if(e.isBoss){ ctx.font="bold 11px monospace"; ctx.fillStyle="#ffaa55"; ctx.fillText("BOSS x10 HP",e.x-32,e.y-20); }
        else if(e.isElite){ ctx.font="9px monospace"; ctx.fillStyle="#ffaa66"; ctx.fillText("ELITE",e.x-14,e.y-18); }
    }
    
    function drawPlayer(){
        ctx.beginPath();
        ctx.arc(player.x,player.y,player.radius,0,Math.PI*2);
        ctx.fillStyle=characters[selectedCharacterId].color;
        ctx.fill();
        ctx.strokeStyle="#fff";
        ctx.lineWidth=2;
        ctx.stroke();
        let ex=player.direction.x*7, ey=player.direction.y*5;
        ctx.fillStyle="#fff";
        ctx.beginPath(); ctx.arc(player.x-8+ex,player.y-7+ey,5,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(player.x+8+ex,player.y-7+ey,5,0,Math.PI*2); ctx.fill();
        ctx.fillStyle="#000";
        ctx.beginPath(); ctx.arc(player.x-8+ex,player.y-8+ey,3,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(player.x+8+ex,player.y-8+ey,3,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(player.x,player.y+6,10,0,Math.PI); ctx.strokeStyle="#fff"; ctx.stroke();
        let hpPercent=player.hp/player.maxHp;
        ctx.fillStyle="#a33";
        ctx.fillRect(player.x-28,player.y-40,56,6);
        ctx.fillStyle="#3f3";
        ctx.fillRect(player.x-28,player.y-40,56*hpPercent,6);
    }
    
    function drawWeapons(){
        let areaBonus = Math.min(2.0, player.areaBonus || 1);
        for(let [id, w] of activeWeaponsMap) {
            if(w.id === "daggers") {
                let radius = Math.min(150, 52 * areaBonus);
                for(let i=0;i<w.count;i++){
                    let ang = (w.angle||0) + (Math.PI*2/w.count)*i;
                    let wx = player.x + Math.cos(ang)*radius;
                    let wy = player.y + Math.sin(ang)*radius;
                    ctx.save();
                    ctx.translate(wx,wy);
                    ctx.rotate(ang + Math.sin(Date.now()*0.01)*0.3);
                    ctx.fillStyle = "#c0c0c0";
                    ctx.shadowBlur = 6;
                    ctx.beginPath(); ctx.moveTo(0,-4); ctx.lineTo(12,0); ctx.lineTo(0,4); ctx.lineTo(-4,0); ctx.fill();
                    ctx.fillStyle = "#ffaa66";
                    ctx.beginPath(); ctx.moveTo(8,0); ctx.lineTo(12,0); ctx.lineTo(10,-2); ctx.fill();
                    ctx.restore();
                }
            }
            else if(w.id === "book") {
                let radius = Math.min(150, 58 * areaBonus);
                for(let i=0;i<w.count;i++){
                    let ang = (w.angle||0) + (Math.PI*2/w.count)*i;
                    let wx = player.x + Math.cos(ang)*radius;
                    let wy = player.y + Math.sin(ang)*radius;
                    ctx.save();
                    ctx.translate(wx,wy);
                    ctx.rotate(ang + Date.now()*0.008);
                    ctx.fillStyle = "#88ccff";
                    ctx.shadowBlur = 5;
                    ctx.fillRect(-6,-4,12,8);
                    ctx.fillStyle = "#ffffff";
                    for(let s=0;s<3;s++) ctx.fillRect(-3,-2+s*2,6,1);
                    ctx.restore();
                }
            }
            else if(w.id === "bow" || w.id === "staff") {
                ctx.font = "bold 10px monospace";
                ctx.fillStyle = w.color;
                ctx.fillText(`${w.icon} x${w.count}`, player.x-12, player.y-28);
            }
        }
    }
    
    function drawProjectile(p){
        if(p.type === "cross"){
            ctx.save(); ctx.translate(p.x,p.y);
            ctx.rotate(Date.now()*0.01);
            ctx.fillStyle = "#ffdd88";
            ctx.shadowBlur = 8;
            ctx.fillRect(-6,-3,12,6);
            ctx.fillRect(-3,-6,6,12);
            ctx.restore();
        } else if(p.type === "staff"){
            ctx.fillStyle = "#88aaff";
            ctx.shadowBlur = 8;
            ctx.beginPath(); ctx.arc(p.x,p.y,7,0,Math.PI*2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath(); ctx.arc(p.x-2,p.y-2,2,0,Math.PI*2);
            ctx.fill();
        } else if(p.type === "arrow"){
            ctx.save(); ctx.translate(p.x,p.y);
            ctx.rotate(Math.atan2(p.vy, p.vx));
            ctx.fillStyle = "#ccaa88";
            ctx.beginPath(); ctx.moveTo(0,-2); ctx.lineTo(8,0); ctx.lineTo(0,2); ctx.fill();
            ctx.fillStyle = "#aa8866";
            ctx.fillRect(6,-1,4,2);
            ctx.restore();
        } else if(p.type === "ring"){
            for(let i=0;i<12;i++){
                let ang = Date.now()*0.01 + i;
                let dx = Math.cos(ang)*p.radius;
                let dy = Math.sin(ang)*p.radius;
                ctx.fillStyle = `rgba(255,100,50,${0.6+Math.sin(Date.now()*0.01)*0.2})`;
                ctx.beginPath(); ctx.arc(p.x+dx,p.y+dy,6,0,Math.PI*2);
                ctx.fill();
            }
        } else if(p.type === "axe"){
            ctx.save(); ctx.translate(p.x,p.y);
            ctx.rotate(Date.now()*0.02);
            ctx.fillStyle = "#ccaa88";
            ctx.shadowBlur = 6;
            ctx.beginPath(); ctx.moveTo(0,-6); ctx.lineTo(8,0); ctx.lineTo(0,6); ctx.lineTo(-4,0); ctx.fill();
            ctx.fillStyle = "#aa8866";
            ctx.fillRect(-2,-2,4,4);
            ctx.restore();
        } else if(p.type === "lightning_effect"){
            ctx.beginPath();
            ctx.strokeStyle = "#ffff88";
            ctx.lineWidth = 4;
            ctx.moveTo(p.x,p.y);
            ctx.lineTo(p.tx,p.ty);
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
    }
    
    function drawFinalBoss(){
        if(!finalBoss) return;
        ctx.beginPath();
        ctx.arc(finalBoss.x, finalBoss.y, finalBoss.radius, 0, Math.PI*2);
        ctx.fillStyle = finalBoss.color;
        ctx.fill();
        ctx.strokeStyle = "#ff0000";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 24px monospace";
        ctx.fillText("👾 ФИНАЛЬНЫЙ БОСС", finalBoss.x-80, finalBoss.y-50);
        ctx.font = "bold 14px monospace";
        ctx.fillStyle = "#ffaa55";
        ctx.fillText(`HP: ${Math.floor(finalBoss.hp)}/${finalBoss.maxHp}`, finalBoss.x-50, finalBoss.y+finalBoss.radius+15);
        
        for(let p of finalBossProjectiles) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 8, 0, Math.PI*2);
            ctx.fillStyle = "#ff6666";
            ctx.fill();
            ctx.fillStyle = "#ffff00";
            ctx.font = "bold 12px monospace";
            ctx.fillText("💥", p.x-4, p.y+4);
        }
    }
    
    function drawXpGem(g){
        let alpha = Math.min(1, g.life/1.5);
        ctx.beginPath(); ctx.arc(g.x,g.y,8,0,Math.PI*2);
        ctx.fillStyle = `rgba(255,200,100,${alpha})`;
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,200,${alpha})`;
        ctx.font = "bold 9px monospace";
        ctx.fillText("XP",g.x-5,g.y+3);
    }
    
    function drawChest(c){
        ctx.fillStyle = c.isBoss ? "#ffaa44" : "#e6b422";
        ctx.fillRect(c.x-12,c.y-12,24,24);
        ctx.fillStyle = "#8b5a2b";
        ctx.fillRect(c.x-4,c.y-4,8,8);
        ctx.font = "bold 16px monospace";
        ctx.fillStyle = "#fff";
        ctx.fillText(c.isBoss ? "👑" : "🎁", c.x-6, c.y+6);
        if(c.isBoss){ ctx.font = "bold 9px monospace"; ctx.fillStyle = "#ffaa66"; ctx.fillText("+2",c.x-4,c.y-16); }
    }
    
    function drawParticle(p){
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x-2,p.y-2,4,4);
    }
    
    function drawMinimap(){
        let x=canvas.width-MINIMAP_SIZE-MINIMAP_PADDING;
        let y=canvas.height-MINIMAP_SIZE-MINIMAP_PADDING;
        ctx.fillStyle="#000000aa";
        ctx.fillRect(x,y,MINIMAP_SIZE,MINIMAP_SIZE);
        ctx.strokeStyle="#ffb347";
        ctx.strokeRect(x,y,MINIMAP_SIZE,MINIMAP_SIZE);
        let scaleX=MINIMAP_SIZE/WORLD_W;
        let scaleY=MINIMAP_SIZE/WORLD_H;
        if(gamePhase === "normal") {
            for(let e of enemies){
                let mx=x+e.x*scaleX;
                let my=y+e.y*scaleY;
                ctx.beginPath();
                ctx.fillStyle=e.isBoss?"#f66":(e.isElite?"#fa6":"#f33");
                ctx.arc(mx,my,e.isBoss?4:2,0,Math.PI*2);
                ctx.fill();
            }
        } else if(finalBoss) {
            let mx=x+finalBoss.x*scaleX;
            let my=y+finalBoss.y*scaleY;
            ctx.beginPath();
            ctx.fillStyle="#ff0000";
            ctx.arc(mx,my,6,0,Math.PI*2);
            ctx.fill();
        }
        let px=x+player.x*scaleX;
        let py=y+player.y*scaleY;
        ctx.beginPath(); ctx.fillStyle="#fff"; ctx.arc(px,py,4,0,Math.PI*2); ctx.fill();
    }
    
    function render(){
        ctx.clearRect(0,0,canvas.width,canvas.height);
        camera.x=player.x-canvas.width/2;
        camera.y=player.y-canvas.height/2;
        camera.x=Math.min(Math.max(camera.x,0),WORLD_W-canvas.width);
        camera.y=Math.min(Math.max(camera.y,0),WORLD_H-canvas.height);
        ctx.save();
        ctx.translate(-camera.x,-camera.y);
        drawBackground();
        if(gamePhase === "normal") {
            for(let e of enemies) drawEnemy(e);
            for(let p of projectiles) drawProjectile(p);
        } else {
            if(finalBoss) drawFinalBoss();
            for(let p of projectiles) drawProjectile(p);
        }
        for(let g of xpGems) drawXpGem(g);
        for(let c of chests) drawChest(c);
        for(let p of particles) drawParticle(p);
        drawWeapons();
        drawPlayer();
        ctx.restore();
        drawMinimap();
        
        let remaining = Math.max(0, GAME_DURATION - gameTime);
        document.getElementById("timerDisplay").innerText=`${Math.floor(remaining/60)}:${Math.floor(remaining%60).toString().padStart(2,'0')}`;
        let remainingWave=Math.max(0,waveDuration-waveTimer);
        document.getElementById("waveInfo").innerHTML= gamePhase === "normal" ? `🌊 ВОЛНА ${currentWave} | ${Math.floor(remainingWave/60)}:${Math.floor(remainingWave%60).toString().padStart(2,'0')} | 🧬 +${Math.floor((currentWave-1)*20)}% силы` : "👾 ФИНАЛЬНЫЙ БОСС! 👾";
        let bossTime=Math.max(0,bossCooldown-bossTimer);
        document.getElementById("bossTimer").innerText= gamePhase === "normal" ? `${Math.floor(bossTime/60)}:${Math.floor(bossTime%60).toString().padStart(2,'0')}` : "BOSS";
        document.getElementById("hpDisplay").innerText = `${Math.floor(player.hp)}/${player.maxHp}`;
        document.getElementById("killCount").innerText=player.kills;
        document.getElementById("levelVal").innerText=player.level;
        document.getElementById("activeSkillsCount").innerText=activeSkills.length;
        document.getElementById("weaponsCount").innerText=activeWeaponsMap.size;
        document.getElementById("xpFill").style.width=(player.exp/player.expNeeded*100)+"%";
        document.getElementById("xpCurrent").innerText=Math.floor(player.exp);
        document.getElementById("xpNeeded").innerText=player.expNeeded;
        document.getElementById("coordDisplay").innerHTML=`📍 ${Math.floor(player.x)},${Math.floor(player.y)}`;
        
        if(isPaused) {
            ctx.font = "bold 20px monospace";
            ctx.fillStyle = "#ffb347";
            ctx.shadowBlur = 10;
            ctx.textAlign = "center";
            ctx.fillText("⏸ ПАУЗА - ВЫБЕРИ УЛУЧШЕНИЕ", canvas.width/2, 50);
            ctx.textAlign = "left";
            ctx.shadowBlur = 0;
        }
    }
    
    function gameLoop(now){
        let delta=Math.min(0.033,(now-_lastFrameTime)/1000);
        if(delta<=0 || _lastFrameTime===0){ _lastFrameTime=now; requestAnimationFrame(gameLoop); return; }
        _lastFrameTime=now;
        if(gameActive && !isPaused){
            gameTime+=delta;
            updateGame(delta);
        }
        render();
        requestAnimationFrame(gameLoop);
    }
    
    function init(){
        let overlay=document.getElementById("menuOverlay");
        overlay.innerHTML=`<div class="menu-panel"><h2>⚔️ ВЫБЕРИ ГЕРОЯ</h2><div class="character-select" id="charSelect"></div><button id="startBtn">▶ НАЧАТЬ</button>
        <p style="margin-top:8px;font-size:10px;">🎮 15 минут → Финальный Босс (x10 HP, стреляет) → Победа!<br>💥 Отбрасывание врагов при попадании! Опыт живёт 1.5 минуты.<br>🔥 Огненное кольцо: +50% урона, +10% радиус за стак<br>⚡ Молния: +1 луч, +20% урона за стак<br>⚔️ Скилы: Ярость +20%, Удача +20%, Броня -20%<br>📏 Радиус атаки ограничен (кинжалы/книга ≤150, кольцо ≤300).</p></div>`;
        let container=overlay.querySelector("#charSelect");
        characters.forEach((ch,idx)=>{
            let div=document.createElement("div");
            div.className=`char-card ${idx===0?"selected":""}`;
            div.innerHTML=`<strong>${ch.name}</strong><br><span class="small-text">${ch.desc}</span><br><span style="font-size:9px;">⚔️ ${allWeapons.find(w=>w.id===ch.startWeapon).name}<br>✨ ${ch.startSkill}<br>${ch.bonus}</span>`;
            div.onclick=()=>{ document.querySelectorAll(".char-card").forEach(c=>c.classList.remove("selected")); div.classList.add("selected"); selectedCharacterId=idx; };
            container.appendChild(div);
        });
        document.getElementById("startBtn").onclick=()=>{
            activeWeaponsMap.clear();
            activeSkills = [];
            applyCharacterStats(selectedCharacterId);
            enemies=[]; xpGems=[]; chests=[]; particles=[]; projectiles=[]; finalBossProjectiles=[];
            gameTime=0; player.kills=0; player.bossKills=0; player.eliteKills=0;
            player.level=1; player.exp=0; player.hp=player.maxHp;
            player.x=WORLD_W/2; player.y=WORLD_H/2;
            player.expNeeded = getExpNeeded(1);
            gameActive=true; currentWave=1; waveTimer=0;
            MAX_ENEMIES = 80;
            bossTimer=0; bossSpawned=false; bossWarningActive=false;
            isPaused = false;
            pendingLevelUps = 0;
            gamePhase = "normal";
            finalBoss = null;
            document.getElementById("finalBossHealth").style.display = "none";
            overlay.style.display="none";
            canvas.focus();
            _lastFrameTime=0;
            requestAnimationFrame(gameLoop);
        };
    }
    init();
})();
</script>
</body>
</html>