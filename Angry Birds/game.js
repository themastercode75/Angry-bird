const config = {
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#87CEEB',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1 }
        }
    },
    scene: {
        preload,
        create,
        update
    }
};

const game = new Phaser.Game(config);
let birdsLeft = 3;
let birdsText;
let hasLaunched = false;
let bird;
let pigs = [];
let isDragging = false;
let startPoint = { x: 200, y: window.innerHeight - 150 };
let canShoot = true;
let score = 0;
let scoreText;
let gameOver = false;
function preload() {
    this.load.image('bird', 'assets/bird.png');
    this.load.image('pig', 'assets/pig.png');
    this.load.image('sling', 'assets/slingshot.png');
}

function create() {
   this.matter.world.engine.positionIterations = 12;
   this.matter.world.engine.velocityIterations = 12;
   this.matter.world.engine.constraintIterations = 4;
   this.matter.world.setGravity(0, 0.8);
   //manual reset with R key
   this.input.keyboard.on('keydown-R', () => {
    location.reload();
});

    // ✅ Ground
   this.matter.add.rectangle(
    window.innerWidth / 2,
    window.innerHeight - 20,
    window.innerWidth,
    40,
    {
        isStatic: true,
        friction: 0.1,        // 🔥 lower friction
        frictionStatic: 0.1
    }
);

    // ✅ Bird
    bird = this.matter.add.image(startPoint.x, startPoint.y, 'bird');
    bird.setCircle();
    bird.setScale(0.15);
    bird.setBounce(0.8);
    birdsLeft = 3;
   bird.setMass(2);          // 🔥 stronger impact
bird.setFrictionAir(0.0); // slows it slightly
bird.setData('type', 'bird');
birdsText = this.add.text(20, 20, 'Birds: 3', {
    fontSize: '24px',
    fill: '#000'
});
bird.setDepth(1);
birdsLeft = 3;

birdsText = this.add.text(20, 50, 'Birds: 3', {
    fontSize: '24px',
    fill: '#000'
});
   //slingshot
   this.sling = this.add.image(startPoint.x, startPoint.y + 20, 'sling');
this.sling.setScale(0.25);
this.sling.setDepth(0); // behind bird

    // ✅ Pigs
    let baseX = window.innerWidth - 350;
let baseY = window.innerHeight - 80;

for (let i = 0; i < 3; i++) {
    let pig = this.matter.add.image(
        baseX + (i % 2) * 60,
        baseY - Math.floor(i / 2) * 60,
        'pig'
    );
pig.setCircle();      // physics shape
pig.setScale(0.15);   // 🔥 MUST be AFTER setCircle
pig.setStatic(false);
pig.setMass(1);          // 🔥 stronger impact
pig.setBounce(0.3);
pig.setFriction(1);
pig.setFrictionStatic(1);
pig.setData('type', 'pig');

pigs.push(pig);
}
 // 🎯 Score
    scoreText = this.add.text(20, 60, 'Score: 0', {
        fontSize: '24px',
        fill: '#000'
    });
    // 🎯 Mouse down
 this.input.on('pointerdown', (pointer) => {
    if (!canShoot) return;

    let dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, bird.x, bird.y);

    if (dist < 50) {
        isDragging = true;
    }
});

    // 🎯 Drag
  this.input.on('pointermove', (pointer) => {
    if (!isDragging || !canShoot) return;

    let dx = pointer.x - startPoint.x;
    let dy = pointer.y - startPoint.y;

    let maxDist = 100;
    let dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > maxDist) {
        dx *= maxDist / dist;
        dy *= maxDist / dist;
    }

    bird.setPosition(startPoint.x + dx, startPoint.y + dy);
});

    // 🚀 Release (launch)
 this.input.on('pointerup', () => {
    if (isDragging) {
        isDragging = false;

        // 🔥 allow movement again
        bird.setStatic(false);

        let dx = startPoint.x - bird.x;
        let dy = startPoint.y - bird.y;

        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist === 0) return;

        let nx = dx / dist;
        let ny = dy / dist;

        bird.setVelocity(0, 0);

        let power = 15;

        bird.setVelocity(nx * power, ny * power);

        hasLaunched = true;
         // 🔥 THIS IS THE KEY LINE
    birdsLeft--;

    // 🔥 update UI
    birdsText.setText('Birds: ' + birdsLeft);
    }
});
    // 🎨 Draw slingshot line
    this.graphics = this.add.graphics();

this.matter.world.on('collisionstart', (event) => {
    event.pairs.forEach((pair) => {
        let A = pair.bodyA.gameObject;
        let B = pair.bodyB.gameObject;

        if (!A || !B) return;

        let typeA = A.getData('type');
        let typeB = B.getData('type');

        // 🧪 DEBUG
        console.log(typeA, "hit", typeB);

        // check bird hits pig
        if (
            (typeA === 'bird' && typeB === 'pig') ||
            (typeB === 'bird' && typeA === 'pig')
        ) {
            let pig = (typeA === 'pig') ? A : B;

            // 🔥 DESTROY DIRECTLY (no speed check for now)
            if (pig) {
    pig.destroy();
    pigs = pigs.filter(p => p !== pig);

    // 🔥 add score
    score += 100;
    scoreText.setText('Score: ' + score);
}
        }
    });
});
//manual reset with R key
this.input.keyboard.on('keydown-R', () => {
    resetBird(this);
});

this.matter.world.on('collisionstart', (event) => {
    event.pairs.forEach((pair) => {
        let bodyA = pair.bodyA.gameObject;
        let bodyB = pair.bodyB.gameObject;

        if (!bodyA || !bodyB) return;

        let pig = null;

        // check collision between bird and pig
        if (bodyA === bird && pigs.includes(bodyB)) {
            pig = bodyB;
        } else if (bodyB === bird && pigs.includes(bodyA)) {
            pig = bodyA;
        }

        if (pig) {
            console.log("HIT!", bird.body.speed);

            // 🔥 LOWER threshold (important)
            if (bird.body.speed > 1) {
                pig.destroy();
                pigs = pigs.filter(p => p !== pig);
            }
        }
    });
});
}


function update() {
    // Draw slingshot band
    this.graphics.clear();

    this.graphics.lineStyle(4, 0x8B4513);
    this.graphics.beginPath();
    this.graphics.moveTo(startPoint.x, startPoint.y);
    this.graphics.lineTo(bird.x, bird.y);
    this.graphics.strokePath();
    if (bird.y > window.innerHeight || bird.x > window.innerWidth) {
    resetBird(this);
}
if (hasLaunched && bird && bird.body && bird.body.speed < 0.2) {
    bird.destroy();
    bird = null;

    if (birdsLeft > 0) {
        spawnBird(this);
    }
}
let maxSpeed = 30;

if (bird.body.speed > maxSpeed) {
    let scale = maxSpeed / bird.body.speed;
    bird.setVelocity(
        bird.body.velocity.x * scale,
        bird.body.velocity.y * scale
    );
}
if (!gameOver && pigs.length === 0) {
    gameOver = true;

    this.add.text(
        window.innerWidth / 2 - 120,
        window.innerHeight / 2,
        "YOU WIN!",
        { fontSize: '40px', fill: '#000' }
    );

    this.scene.pause();
}
if (hasLaunched && bird && bird.body && bird.body.speed < 0.2) {

    bird.destroy();
    bird = null;

    // 🔥 LOSE condition (FINAL)
    if (birdsLeft === 0 && !gameOver) {
        gameOver = true;

        let text = this.add.text(
            window.innerWidth / 2 - 150,
            window.innerHeight / 2,
            "YOU LOSE!",
            {
                fontSize: '50px',
                fill: '#ff0000'
            }
        );

        text.setDepth(100);

        this.time.delayedCall(100, () => {
            this.scene.pause();
        });

        return;
    }

    // 🔥 spawn next bird
    if (birdsLeft > 0) {
        spawnBird(this);
    }
}
function spawnBird(scene) {
    if (bird) {
        bird.destroy();
    }

    bird = scene.matter.add.image(startPoint.x, startPoint.y, 'bird');

    bird.setCircle();
    bird.setScale(0.15);

    bird.setVelocity(0, 0);
    bird.setAngularVelocity(0);

    bird.setMass(3);
    bird.setFrictionAir(0);
    bird.setBounce(0.8);

    // 🔥 freeze at start
    bird.setStatic(true);

    bird.setData('type', 'bird');

    // 🔥 reset states
    isDragging = false;
    hasLaunched = false;
    canShoot = true;
}}