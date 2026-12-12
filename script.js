var canvas = document.getElementById("myCanvas");
var ctx = canvas.getContext("2d");

let HP = 3
  
const trashTypes = {
  Rest: "rgb(124, 131, 134)",
  Papier: "rgb(0, 105, 180)",
  Wertstoff: "rgb(255, 221, 0)",
  Bio: "rgb(11, 154, 51)"
};

const positions = [60,180,300,420];
const debug = 0

class Trash {
  constructor(game, i) {
    this.game = game
    this.type = Object.values(trashTypes)[i];
    this.radius = 30
    this.fallSpeed = 100;
    this.x = positions[Math.floor(Math.random() * positions.length)];
    this.y = -this.radius; 
    this.visible = true;

    this.debugInfo = this.y
  }

  draw(ctx) {
    if (this.visible) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
      ctx.fillStyle = this.type;
      ctx.fill();
      ctx.closePath();
      
      //console.log(this.type, trashTypes.Wertstoff)
      //if (this.type === trashTypes.Wertstoff) {
      //  ctx.drawImage(this.spritesWertstoff, this.x-this.radius, this.y-this.radius, this.radius*2, this.radius*2);
      //}

    }
    if (debug) {
      ctx.font = "22px Arial";
      ctx.fillStyle = "white";
      ctx.fillText(this.debugInfo, this.x -17, this.y +10);
    }
  }

  update() {
    //this.debugInfo = Math.round(this.y)
    if (HP <= 0) return;
    this.move()
    this.checkIfInTheBin()
  }

  move() {
    this.y += this.fallSpeed * this.game.dt
  }

  checkIfInTheBin() {
    const landingBin = this.game.bins.find(bin => findClosestX(bin) === this.x);
    if (landingBin) {
      if (this.y > ((canvas.height - landingBin.height)+this.radius) ) {

        if (this.type === landingBin.color) {
          this.game.correct()
        } else {
          this.game.incorrect()
        }
        this.spawnNewTrash()

      }
    }
  }

  spawnNewTrash() {
    this.x = positions[Math.floor(Math.random() * positions.length)];
    this.y = -this.radius; 
    this.type = Object.values(trashTypes)[Math.floor(Math.random() * Object.keys(trashTypes).length)];
  }

}


class Bin {
  constructor(game, i) {
    this.game = game
    this.width = 120;
    this.height = 170;
    this.x = positions[i]-(this.width/2);
    this.y = canvas.height - this.height;
    this.maskX = this.x     //
    this.targetX = undefined;
    this.targetY = undefined;
    this.offsetX = 0
    this.position = i;      //0 1 2 or 3
    this.color = Object.values(trashTypes)[i];
    this.visible = true;
    this.layer = i;
    this.clicked = false
    this.debugInfo = this.position
  }

  draw(ctx) {
    const tempTargetX = positions[this.position] - this.width / 2; 
    this.maskX += ((tempTargetX - this.x) * 0.09) + ((this.x - this.maskX) * 0.22);

    if (this.visible) {
      ctx.fillStyle = this.color;
      ctx.fillRect(this.maskX, this.y, this.width, this.height);
    }
    if (this.visible && (this.clicked || this.lastClicked)) {
      const showTargetX = positions[this.position] - this.width / 2;
      const showTargetY = canvas.height - this.height
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = this.color;
      ctx.fillRect(showTargetX, showTargetY, this.width, this.height);
      ctx.globalAlpha = 1;
    }
    if (debug) {
      ctx.globalAlpha = 0.0;
      ctx.fillStyle = this.color;
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.globalAlpha = 1;

      ctx.font = "33px Arial";
      ctx.fillStyle = "black";
      ctx.fillText(this.debugInfo, this.maskX +10, 615);
    }
  }

  update() {
    this.debugInfo = this.x
    this.moveToTarget()

    if (this.game.mouse.wasClickRightNow) {
      this.click()
    }
    if (this.game.mouse.wasUnclickRightNow) {
      this.onRelease()
    }
    if (this.clicked) {
      this.move()
    }
  }

  moveToTarget() {
    const speed = 0.1 * (this.game.testTrash.y > 200 ? this.game.testTrash.y / 200 : 1); // The lower the value, the smoother the movement. The lower the ball, the faster the bins move.
    if (this.targetX !== undefined) {
      this.x += (this.targetX - this.x) * speed;
      // stop moving if almost there
      if (Math.abs(this.x - this.targetX) < 1) {
        this.x = this.targetX;
        this.targetX = undefined;
      }
    }
    
    if (this.targetY !== undefined) {
      this.y += (this.targetY - this.y) * (speed*2);
      // stop moving if almost there
      if (Math.abs(this.y - this.targetY) < 0.2) {
        this.y = this.targetY;
        this.targetY = undefined;
      }
    }
    if (!this.clicked) {
      this.maskX = this.x
    }
  }

  restrictByBorder () {
    if (this.x < 0) {
      this.x = 0
    } else if (this.x + this.width > canvas.width) {
      this.x = canvas.width - this.width
    }
  }
  
  click() {
    const mouse = this.game.mouse
    this.lastClicked = false;
    const sortedBins = this.game.bins.slice().sort((a, b) => a.layer - b.layer);
    const hitBin = sortedBins.find(bin =>
      mouse.x >= bin.x &&
      mouse.x <= bin.x + this.width &&
      mouse.y >= bin.y &&
      mouse.y <= bin.y + this.height
    );

    if (hitBin) {
      hitBin.clicked = true
      if (this.clicked) {
        this.game.bins.forEach(bin => {
          if (bin.layer < this.layer) { 
            bin.layer += 1; 
          };
        });
        this.layer = 0; 
        this.targetY = undefined
        this.y = canvas.height - this.height - 4;
        this.targetX = undefined
        this.offsetX = mouse.x - this.x;
    }
    }
  }

  move() {
    if (!this.clicked) return;

    // find the nearest position
    const newX = findClosestX(this);

    // find position number (index)
    const newPosition = positions.findIndex(p => p === newX); 
    this.game.bins.forEach(bin => {
      if (!bin.clicked) {
        if (this.position < newPosition && bin.position > this.position && bin.position <= newPosition) {

          bin.position -= 1; 

        } else if (this.position > newPosition && bin.position < this.position && bin.position >= newPosition) { 
          bin.position += 1;

        };
      };
    });
    this.position = newPosition

    // update the X-coordinates of all bins
    this.game.bins.forEach(bin => {
      if (!bin.clicked) {
        bin.targetX = positions[bin.position] - bin.width / 2;
      }

    });

    this.x = this.game.mouse.x - this.offsetX;

    this.restrictByBorder()

  }

  onRelease() {
    if (!this.clicked) return;
    this.x = this.maskX
    this.targetY = canvas.height - this.height
    this.targetX = positions[this.position] - this.width / 2;
    this.clicked = false;
    this.lastClicked = true;
  }
}


class Window {
  constructor(game, x, y, width, height, text=undefined, color="#fffaed") {
    this.game = game
    this.x = x
    this.y = y
    this.width = width
    this.height = height
    this.color = color
    this.text = text
    this.visible = true
  }

  draw(ctx) {
    if (this.visible) {
      ctx.beginPath();
      ctx.fillStyle = "black";
      ctx.globalAlpha = 0.2;
      ctx.roundRect(this.x-3, this.y-3, this.width+6, this.height+6, 23);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.fillStyle = this.color;
      ctx.roundRect(this.x, this.y, this.width, this.height, 20);
      ctx.fill();

      if (!this.text) return;
      ctx.font = "42px Arial";
      ctx.fillStyle = "#0e347a";
      ctx.textAlign = "center";
      ctx.fillText(this.text, this.x+(this.width/2), this.y + 50);
      ctx.textAlign = "start";
    }
  }

}

class Button {
  constructor(game, funktion, x, y, onClick, width = 70, height = 70, text=undefined, color = "#ef7c00", textColor = "#ffffff") {
    this.game = game
    this.funktion = funktion;
    this.x = x;
    this.y = y;
    this.onClick = onClick
    this.width = width;
    this.height = height;
    this.text = text
    this.color = color;
    this.visible = false
    this.textColor = textColor
    this.hovered = false
    this.hoverDarkPower = 0.12
  }
  
  draw(ctx) {
    if (this.visible) {
      this.drawShadow(this.x, this.y, this.width, this.height+5, 10)

      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.roundRect(this.x, this.y, this.width, this.height, 10);
      ctx.fill();

      if (this.hovered) {
        ctx.globalAlpha = this.hoverDarkPower;
        ctx.fillStyle = "black";
        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.height, 10);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (!this.text) return;
      ctx.font = "42px Arial";
      ctx.fillStyle = this.textColor;
      ctx.textAlign = "center";
      ctx.fillText(this.text, this.x+(this.width/2), this.y + 50);
      ctx.textAlign = "start";
    }
  }

  drawShadow(x, y, w, h, r) {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = "black";
    if (this.hovered) {
      ctx.globalAlpha = 0.2 + this.hoverDarkPower;
    } else {
      ctx.globalAlpha = 0.2; 
    }
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  update() {
    this.hovered = false;
    if (this.visible) {
      if (this.game.mouse.x >= this.x &&
        this.game.mouse.x <= this.x + this.width &&
        this.game.mouse.y >= this.y &&
        this.game.mouse.y <= this.y + this.height
      ) {
        if (this.game.mouse.wasClickRightNow) {this.onClick();} else {this.hovered = true;}
      }
    }

    if (this.visible && this.game.mouse.wasClickRightNow) {
      if (this.game.mouse.x >= this.x &&
        this.game.mouse.x <= this.x + this.width &&
        this.game.mouse.y >= this.y &&
        this.game.mouse.y <= this.y + this.height
      ) {
        this.onClick();
      }
    }
  }
  
  click(mouseX, mouseY) {
    if (this.visible) {
      if (mouseX >= this.x &&
        mouseX <= this.x + this.width &&
        mouseY >= this.y &&
        mouseY <= this.y + this.height
      ) {
        this.onClick();
      }
    }
  }
}


function findClosestX(d) {
  const closestX = positions.reduce((prev, curr) =>
    Math.abs(curr - (d.x+d.width/2)) < Math.abs(prev - (d.x+d.width/2))
    ? curr
    : prev
  );
  return closestX
}

function getMousePos(canvas, event) {
  const rect = canvas.getBoundingClientRect();

  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  return {
    mouseX: (event.clientX - rect.left) * scaleX,
    mouseY: (event.clientY - rect.top) * scaleY
  }
}

function drawHP() {
  ctx.font = "52px Arial";
  ctx.fillStyle = "black";
  ctx.textAlign = "left";
  ctx.fillText(HP + "❤️", 5, 50);
}


class InputHandler {
  constructor(game) {
    this.game = game;
    canvas.addEventListener("mousedown", () => {
      this.game.mouse.wasClickRightNow = true
    });

    //Moving bin
    window.addEventListener("mousemove", (event) => {
      this.game.mouse.x = getMousePos(canvas, event).mouseX;
      this.game.mouse.y = getMousePos(canvas, event).mouseY;
    });

    //Mouse was released
    window.addEventListener("mouseup", () => {
      this.game.mouse.wasUnclickRightNow = true
    });
  }
}

class Mouse {
  constructor(game) {
    this.game = game
    this.x = 0
    this.y = 0
    this.wasClickRightNow = false
    this.wasUnclickRightNow = false
    this.eventFrame = false
  }

  update() {
    if (this.wasClickRightNow || this.wasUnclickRightNow) {
      if (this.eventFrame) {
        this.wasClickRightNow = false
        this.wasUnclickRightNow = false
        this.eventFrame = false
      } else {
        this.eventFrame = true
      }
    }

  }
}

class Game {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.dt = 0
    this.lightPower = 0
    this.lightColor = "rgb(170, 255, 190)";

    this.bins = [];
    for (let i = 0; i < 4; i++) {
      this.bins.push(new Bin(this, i));
    }
    this.testTrash = new Trash(this, Math.floor(Math.random() * Object.keys(trashTypes).length))

    this.loseWindow = new Window(this, 15, 150, this.width - 30, this.height - 400, "Du hast verloren!")
    this.retryButton = new Button(this, "retry", 0, this.height/2, () => {HP = 3;}, width = 370, height = 70, "Erneut versuchen!");
    this.retryButton.x = this.width/2 - this.retryButton.width/2;

    this.mouse = new Mouse(this);

    this.input = new InputHandler(this);
  }

  update() {
    this.mouse.update()
    this.testTrash.update()
    
    this.bins.forEach(bin => {
      bin.update()
    });
    this.testTrash.update() 

    if (HP > 0) { 
      this.retryButton.visible = false;
      this.loseWindow.visible = false;
      this.testTrash.visible = true;
    } else {
      this.retryButton.update();
      this.retryButton.visible = true;
      this.loseWindow.visible = true;
      this.testTrash.visible = false
    }
  }

  correct() {
    this.lightPower = 20
    this.lightColor = "rgb(140, 255, 160)";
  }

  incorrect() {
    HP -= 1;
    this.lightPower = 20
    this.lightColor = "rgb(255, 150, 150)";
  }

  draw(ctx) {
    ctx.globalAlpha = this.lightPower/100;
    ctx.fillStyle = this.lightColor;
    ctx.fillRect(0, 0, this.width, this.height);
    this.lightPower = Math.max(0, this.lightPower - (40 *this.dt))
    ctx.globalAlpha = 1;

    drawHP()

    this.testTrash.draw(ctx)

    const sortedBins = this.bins.slice().sort((a, b) => b.layer - a.layer);
    // draw them in the sort order
    sortedBins.forEach(bin => {
      bin.draw(ctx);
    });
    
    this.loseWindow.draw(ctx)
    this.retryButton.draw(ctx);
  }
}

const game = new Game(canvas.width, canvas.height);

let lastTime = 0;

function draw(currentTime) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  game.dt = (currentTime - lastTime) / 1000;
  lastTime = currentTime;

  game.draw(ctx);
  game.update();
  
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);