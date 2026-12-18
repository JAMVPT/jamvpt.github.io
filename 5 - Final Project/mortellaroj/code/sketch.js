/**
 * Holds elements that don't move - like walls
 */
let world;
/**
 * Holds moveable elements - like players and boxes
 */
let objects;
/**
 * The key that used last frame
 */
let lastKeyDown;
/**
 * Direction the player moved
 */
let playerMoveDirection;
/**
 * Current level number
 */
let currentLevel;
/**
 * If the player has won the level
 */
let hasWonLevel;

let wallTexture;
let boxTexture;
let boxEdgeTexture;
let boxOnPressurePlateTexture;

/**
 * Size of each grid square
 */
let GRID_SIZE;

/**
 * Items in world
 */
const ITEM = Object.freeze({
    /**
     * Air - allows all movement
     */
    AIRR: 0,
    /**
     * Wall - no movement onto
     */
    WALL: 1,
    /**
     * Preasure plate - allows all movement - Must have a box covering it to win
     */
    PRPL: 2,
    /**
     * Upwards One Way - allows movement from all directions except from above
     */
    UPOW: 3,
    /**
     * Right One Way - allows movement from all directions except from the right
     */
    RTOW: 4,
    /**
     * Downwards One Way - allows movement from all directions except from below
     */
    DNOW: 5,
    /**
     * Left One Way - allows movement from all directions except from the left
     */
    LTOW: 6,
});

/**
 * Possible Directions
 */
const DIRECTION = Object.freeze({
    NONE: 0,
    UP: 1,
    RIGHT: 2,
    DOWN: 3,
    LEFT: 4,
});

/**
 * Possible inputs into the game
 */
const KEY = Object.freeze({
    NONE: 0,
    W: 1,
    D: 2,
    S: 3,
    A: 4,
    O: 5,
});

/**
 * Class representing a player object
 */
class Player {
    /**
     * X position
     */
    x;
    /**
     * Y position
     */
    y;
    /**
     * If the player has move this tick
     */
    hasMoved;

    /**
     * Creates a new player object
     * @param {int} x X position
     * @param {int} y Y position
     */
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.hasMoved = false;
    }

    /**
     * Checks if the player object can move
     * @param {DIRECTION} direction NOT USED
     * @param {Array} moveStack Objects that are checking to see of it can move
     * @returns If the player can move
     */
    canMove(direction, moveStack, moveInformationStack) {
        if (this.hasMoved) {
            return false;
        }
        let nX;
        let nY;
        let nDirection = playerMoveDirection;

        // Get next position ignoring portals
        switch (playerMoveDirection) { 
            case DIRECTION.UP:
                nX = this.x;
                nY = this.y - 1;
                break;
            case DIRECTION.RIGHT:
                nX = this.x + 1;
                nY = this.y;
                break;
            case DIRECTION.DOWN:
                nX = this.x;
                nY = this.y + 1;
                break;
            case DIRECTION.LEFT:
                nX = this.x - 1;
                nY = this.y;
                break;
            default:
                return false;
        }

        // Check for a portal and fix
        let portal = getPortalAt(nX, nY, playerMoveDirection);
        if (portal != null) {
            // Get position relative to the portla
            let portalOffset;
            switch (portal.direction) {
                case DIRECTION.UP:
                    portalOffset = portal.x - nX;
                    break;
                case DIRECTION.RIGHT:
                    portalOffset = portal.y - nY;
                    break;
                case DIRECTION.DOWN:
                    portalOffset = nX - portal.x;
                    break;
                case DIRECTION.LEFT:
                    portalOffset = nY - portal.y ;
                    break;
            }

            switch (portal.pair.direction) {
                case DIRECTION.UP:
                    nX = portal.pair.x - 2 + portalOffset;
                    nY = portal.pair.y - 1;
                    nDirection = DIRECTION.UP;
                    break;
                case DIRECTION.RIGHT:
                    nX = portal.pair.x + 1;
                    nY = portal.pair.y - 2 + portalOffset;
                    nDirection = DIRECTION.RIGHT;
                    break;
                case DIRECTION.DOWN:
                    nX = portal.pair.x + 2 - portalOffset;
                    nY = portal.pair.y + 1;
                    nDirection = DIRECTION.DOWN;
                    break;
                case DIRECTION.LEFT:
                    nX = portal.pair.x - 1;
                    nY = portal.pair.y + 2 - portalOffset;
                    nDirection = DIRECTION.LEFT;
                    break;
                default:
                    return false;
            }
        }
        
        // Check if the player can move
        if (world[nY][nX] != ITEM.WALL && 
                !(world[nY][nX] == ITEM.UPOW && nDirection == DIRECTION.DOWN) && 
                !(world[nY][nX] == ITEM.RTOW && nDirection == DIRECTION.LEFT) && 
                !(world[nY][nX] == ITEM.DNOW && nDirection == DIRECTION.UP) && 
                !(world[nY][nX] == ITEM.LTOW && nDirection == DIRECTION.RIGHT)) { // Checks if the player is colliding with world
            
            moveStack.push(this);
            moveInformationStack.push([nX, nY, nDirection]);
            
            // Try to push any objects in the way
            let objs = getObjectsAtPosition(nX, nY);
            for (let i = 0; i < objs.length; i++) {
                if (!moveStack.includes(objs[i])) { // Handles recursive pushing
                    if (!objs[i].canMove(nDirection, moveStack, moveInformationStack)) {
                        return false;
                    }
                }
            }
            return true;
        }
    }

    /**
     * Moves the player object
     * @param {DIRECTION} direction NOT USED
     * @param {Array} moveStack Objects that are going to move
     */
    move(direction, moveStack) {
        if (this.hasMoved) {
            return false;
        }
        let nX;
        let nY;
        let nDirection = playerMoveDirection;
        switch (playerMoveDirection) {
            case DIRECTION.UP:
                nX = this.x;
                nY = this.y - 1;
                break;
            case DIRECTION.RIGHT:
                nX = this.x + 1;
                nY = this.y;
                break;
            case DIRECTION.DOWN:
                nX = this.x;
                nY = this.y + 1;
                break;
            case DIRECTION.LEFT:
                nX = this.x - 1;
                nY = this.y;
                break;
            default:
                return false;
        }

        let portal = getPortalAt(nX, nY, playerMoveDirection);

        if (portal != null) {
            let portalOffset;
            switch (portal.direction) {
                case DIRECTION.UP:
                    portalOffset = portal.x - nX;
                    break;
                case DIRECTION.RIGHT:
                    portalOffset = portal.y - nY;
                    break;
                case DIRECTION.DOWN:
                    portalOffset = nX - portal.x;
                    break;
                case DIRECTION.LEFT:
                    portalOffset = nY - portal.y ;
                    break;
            }

            switch (portal.pair.direction) {
                case DIRECTION.UP:
                    nX = portal.pair.x - 2 + portalOffset;
                    nY = portal.pair.y - 1;
                    nDirection = DIRECTION.UP;
                    break;
                case DIRECTION.RIGHT:
                    nX = portal.pair.x + 1;
                    nY = portal.pair.y - 2 + portalOffset;
                    nDirection = DIRECTION.RIGHT;
                    break;
                case DIRECTION.DOWN:
                    nX = portal.pair.x + 2 - portalOffset;
                    nY = portal.pair.y + 1;
                    nDirection = DIRECTION.DOWN;
                    break;
                case DIRECTION.LEFT:
                    nX = portal.pair.x - 1;
                    nY = portal.pair.y + 2 - portalOffset;
                    nDirection = DIRECTION.LEFT;
                    break;
                default:
                    return false;
            }
        }
        
        moveStack.push(this);
        let objs = getObjectsAtPosition(nX, nY);
        for (let i = 0; i < objs.length; i++) {
            if (!moveStack.includes(objs[i])) {
                objs[i].move(nDirection, moveStack);
            }
        }
        this.x = nX;
        this.y = nY;
        this.hasMoved = true;
    }

    /**
     * Checks if the player is covering the space
     * @param {int} x X position
     * @param {int} y Y position
     * @param {DIRECTION} direction NOT USED
     * @returns If the player is occupying the input square
     */
    isOccupying(x, y, direction) {
        return this.x == x && this.y == y;
    }

    /**
     * Draws the player to the screen
     */
    draw() {
        image(playerTexture, this.x * GRID_SIZE, this.y * GRID_SIZE, GRID_SIZE, GRID_SIZE);
    }
}

/**
 * Class representing a single square of a box
 */
class BoxSquare {
    /**
     * X position
     */
    x;
    /**
     * Y position
     */
    y;
    /**
     * The boxSquare that is a part of the same box that is above this boxSquare
     */
    up;
    /**
     * The boxSquare that is a part of the same box that is to the left of this boxSquare
     */
    left;
    /**
     * The boxSquare that is a part of the same box that is below this boxSquare
     */
    down;
    /**
     * The boxSquare that is a part of the same box that is to the right of this boxSquare
     */
    right;

    /**
     * Creates a new box square
     * @param {int} x X position
     * @param {int} y Y position
     */
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    /**
     * Checks if the boxSquare object can move
     * @param {DIRECTION} direction Direction to move in
     * @param {Array} moveStack Objects that are checking to see of it can move
     * @returns If the boxSquare can move
     */
    canMove(direction, moveStack, moveInformationStack) {
        let nX; // New x position
        let nY; // New y position
        let nDirection = direction; // New direction
        switch (direction) {
            case DIRECTION.UP:
                nX = this.x;
                nY = this.y - 1;
                break;
            case DIRECTION.RIGHT:
                nX = this.x + 1;
                nY = this.y;
                break;
            case DIRECTION.DOWN:
                nX = this.x;
                nY = this.y + 1;
                break;
            case DIRECTION.LEFT:
                nX = this.x - 1;
                nY = this.y;
                break;
            default:
                return false;
        }

        let portal = getPortalAt(nX, nY, direction);
        if (portal != null) {
            let portalOffset;
            switch (portal.direction) {
                case DIRECTION.UP:
                    portalOffset = portal.x - nX;
                    break;
                case DIRECTION.RIGHT:
                    portalOffset = portal.y - nY;
                    break;
                case DIRECTION.DOWN:
                    portalOffset = nX - portal.x;
                    break;
                case DIRECTION.LEFT:
                    portalOffset = nY - portal.y ;
                    break;
            }

            switch (portal.pair.direction) {
                case DIRECTION.UP:
                    nX = portal.pair.x - 2 + portalOffset;
                    nY = portal.pair.y - 1;
                    nDirection = DIRECTION.UP;
                    break;
                case DIRECTION.RIGHT:
                    nX = portal.pair.x + 1;
                    nY = portal.pair.y - 2 + portalOffset;
                    nDirection = DIRECTION.RIGHT;
                    break;
                case DIRECTION.DOWN:
                    nX = portal.pair.x + 2 - portalOffset;
                    nY = portal.pair.y + 1;
                    nDirection = DIRECTION.DOWN;
                    break;
                case DIRECTION.LEFT:
                    nX = portal.pair.x - 1;
                    nY = portal.pair.y + 2 - portalOffset;
                    nDirection = DIRECTION.LEFT;
                    break;
                default:
                    return false;
            }
        }

        if (world[nY][nX] != ITEM.WALL && 
                !(world[nY][nX] == ITEM.UPOW && nDirection == DIRECTION.DOWN) && 
                !(world[nY][nX] == ITEM.RTOW && nDirection == DIRECTION.LEFT) && 
                !(world[nY][nX] == ITEM.DNOW && nDirection == DIRECTION.UP) && 
                !(world[nY][nX] == ITEM.LTOW && nDirection == DIRECTION.RIGHT)) {
            moveStack.push(this);
            moveInformationStack.push([nX, nY, nDirection]);
            
            // Check if the neighbors can move
            if (this.up != null && !moveStack.includes(this.up)) { // If the up neighbor exists
                let portalTwo = getPortalAt(this.x, this.y - 1, DIRECTION.UP); // Get if a portal is above
                if (portalTwo == null) { // If there is a portal
                    if (!this.up.canMove(direction, moveStack, moveInformationStack)) { // Check if the up neighbor can move
                        return false;
                    }
                } else {
                    if (!this.up.canMove(rotateViaPortal(direction, portalTwo), moveStack, moveInformationStack)) { // Correct push direction for portal
                        return false;
                    }
                }
            }
            if (this.right != null && !moveStack.includes(this.right)) {
                let portalTwo = getPortalAt(this.x + 1, this.y, DIRECTION.RIGHT);
                if (portalTwo == null) {
                    if (!this.right.canMove(direction, moveStack, moveInformationStack)) {
                        return false;
                    }
                } else {
                    if (!this.right.canMove(rotateViaPortal(direction, portalTwo), moveStack, moveInformationStack)) {
                        return false;
                    }
                }
            }
            if (this.down != null && !moveStack.includes(this.down)) {
                let portalTwo = getPortalAt(this.x, this.y + 1, DIRECTION.DOWN);
                if (portalTwo == null) {
                    if (!this.down.canMove(direction, moveStack, moveInformationStack)) {
                        return false;
                    }
                } else {
                    if (!this.down.canMove(rotateViaPortal(direction, portalTwo), moveStack, moveInformationStack)) {
                        return false;
                    }
                }
            }
            if (this.left != null && !moveStack.includes(this.left)) {
                let portalTwo = getPortalAt(this.x - 1, this.y, DIRECTION.LEFT);
                if (portalTwo == null) {
                    if (!this.left.canMove(direction, moveStack, moveInformationStack)) {
                        return false;
                    }
                } else {
                    if (!this.left.canMove(rotateViaPortal(direction, portalTwo), moveStack, moveInformationStack)) {
                        return false;
                    }
                }
            }

            let objs = getObjectsAtPosition(nX, nY);
            for (let i = 0; i < objs.length; i++) { // Pushes other objects
                if (!moveStack.includes(objs[i])) { // Handles recursive pushing
                    if (!objs[i].canMove(nDirection, moveStack, moveInformationStack)) {
                        return false;
                    }
                }
            }

            // Fix a line of boxes intersecting itself when colliding while moving different direction due to being rotated from going through a portal
            for (let i = 0; i < moveInformationStack.length; i++) {
                if (moveStack[i] != this && moveInformationStack[i][0] == nX && moveInformationStack[i][1] == nY) {
                    return false;
                }
            }
            return true;
        }
        return false;
    }

    /**
     * Moves the boxSquare object
     * @param {DIRECTION} direction Direction to move in
     * @param {Array} moveStack Objects that are going to move
     */
    move(direction, moveStack) {
        let nX;
        let nY;
        let nDirection = direction;
        switch (direction) {
            case DIRECTION.UP:
                nX = this.x;
                nY = this.y - 1;
                break;
            case DIRECTION.RIGHT:
                nX = this.x + 1;
                nY = this.y;
                break;
            case DIRECTION.DOWN:
                nX = this.x;
                nY = this.y + 1;
                break;
            case DIRECTION.LEFT:
                nX = this.x - 1;
                nY = this.y;
                break;
            default:
                return false;
        }

        let portal = getPortalAt(nX, nY, direction);
        if (portal != null) {
            let portalOffset;
            switch (portal.direction) {
                case DIRECTION.UP:
                    portalOffset = portal.x - nX;
                    break;
                case DIRECTION.RIGHT:
                    portalOffset = portal.y - nY;
                    break;
                case DIRECTION.DOWN:
                    portalOffset = nX - portal.x;
                    break;
                case DIRECTION.LEFT:
                    portalOffset = nY - portal.y ;
                    break;
            }

            switch (portal.pair.direction) {
                case DIRECTION.UP:
                    nX = portal.pair.x - 2 + portalOffset;
                    nY = portal.pair.y - 1;
                    nDirection = DIRECTION.UP;
                    break;
                case DIRECTION.RIGHT:
                    nX = portal.pair.x + 1;
                    nY = portal.pair.y - 2 + portalOffset;
                    nDirection = DIRECTION.RIGHT;
                    break;
                case DIRECTION.DOWN:
                    nX = portal.pair.x + 2 - portalOffset;
                    nY = portal.pair.y + 1;
                    nDirection = DIRECTION.DOWN;
                    break;
                case DIRECTION.LEFT:
                    nX = portal.pair.x - 1;
                    nY = portal.pair.y + 2 - portalOffset;
                    nDirection = DIRECTION.LEFT;
                    break;
                default:
                    return false;
            }
        }

        moveStack.push(this);
        if (this.up != null && !moveStack.includes(this.up)) {
            let portalTwo = getPortalAt(this.x, this.y - 1, DIRECTION.UP); // Portal inbetween this and it's neighbor
            let nP; // Portal the the neighbor is going into
            switch (rotateViaPortal(direction, portalTwo)) {
                case DIRECTION.UP:
                    nP = getPortalAt(this.up.x, this.up.y - 1, DIRECTION.UP);
                    break;
                case DIRECTION.RIGHT:
                    nP = getPortalAt(this.up.x + 1, this.up.y, DIRECTION.RIGHT);
                    break;
                case DIRECTION.DOWN:
                    nP = getPortalAt(this.up.x, this.up.y + 1, DIRECTION.DOWN);
                    break;
                case DIRECTION.LEFT:
                    nP = getPortalAt(this.up.x - 1, this.up.y, DIRECTION.LEFT);
                    break;
            }

            this.up.move(rotateViaPortal(direction, portalTwo), moveStack);

            let nNP = getNextPosition(nX, nY, rotateViaPortal(DIRECTION.UP, portal)); // The space that the neighbor will be if it doesn't slice the box
            if (!getObjectsAtPosition(nNP[0], nNP[1]).includes(this.up)) { // If the neighbor is in the correct position (to not get sliced)
                switch (rotateViaPortal(rotateViaPortal(DIRECTION.DOWN, portalTwo), nP)) { // Remove neighbor's connection to this
                    case DIRECTION.UP:
                        this.up.up = null;
                        break;
                    case DIRECTION.RIGHT:
                        this.up.right = null;
                        break;
                    case DIRECTION.DOWN:
                        this.up.down = null;
                        break;
                    case DIRECTION.LEFT:
                        this.up.left = null;
                        break;
                }
                this.up = null;
            }
        }
        if (this.right != null && !moveStack.includes(this.right)) {
            let portalTwo = getPortalAt(this.x + 1, this.y, DIRECTION.RIGHT); // Portal inbetween this and it's neighbor
            let nP; // Portal the the neighbor is going into
            switch (rotateViaPortal(direction, portalTwo)) {
                case DIRECTION.UP:
                    nP = getPortalAt(this.right.x, this.right.y - 1, DIRECTION.UP);
                    break;
                case DIRECTION.RIGHT:
                    nP = getPortalAt(this.right.x + 1, this.right.y, DIRECTION.RIGHT);
                    break;
                case DIRECTION.DOWN:
                    nP = getPortalAt(this.right.x, this.right.y + 1, DIRECTION.DOWN);
                    break;
                case DIRECTION.LEFT:
                    nP = getPortalAt(this.right.x - 1, this.right.y, DIRECTION.LEFT);
                    break;
            }

            this.right.move(rotateViaPortal(direction, portalTwo), moveStack);

            let nNP = getNextPosition(nX, nY, rotateViaPortal(DIRECTION.RIGHT, portal)); // The space that the neighbor will be if it doesn't slice the box
            if (!getObjectsAtPosition(nNP[0], nNP[1]).includes(this.right)) { // If the neighbor is in the correct position (to not get sliced)
                switch (rotateViaPortal(rotateViaPortal(DIRECTION.LEFT, portalTwo), nP)) { // Remove neighbor's connection to this
                    case DIRECTION.UP:
                        this.right.up = null;
                        break;
                    case DIRECTION.RIGHT:
                        this.right.right = null;
                        break;
                    case DIRECTION.DOWN:
                        this.right.down = null;
                        break;
                    case DIRECTION.LEFT:
                        this.right.left = null;
                        break;
                }
                this.right = null;
            }
        }
        if (this.down != null && !moveStack.includes(this.down)) {
            let portalTwo = getPortalAt(this.x, this.y + 1, DIRECTION.DOWN); // Portal inbetween this and it's neighbor
            let nP; // Portal the the neighbor is going into
            switch (rotateViaPortal(direction, portalTwo)) {
                case DIRECTION.UP:
                    nP = getPortalAt(this.down.x, this.down.y - 1, DIRECTION.UP);
                    break;
                case DIRECTION.RIGHT:
                    nP = getPortalAt(this.down.x + 1, this.down.y, DIRECTION.RIGHT);
                    break;
                case DIRECTION.DOWN:
                    nP = getPortalAt(this.down.x, this.down.y + 1, DIRECTION.DOWN);
                    break;
                case DIRECTION.LEFT:
                    nP = getPortalAt(this.down.x - 1, this.down.y, DIRECTION.LEFT);
                    break;
            }

            this.down.move(rotateViaPortal(direction, portalTwo), moveStack);

            let nNP = getNextPosition(nX, nY, rotateViaPortal(DIRECTION.DOWN, portal)); // The space that the neighbor will be if it doesn't slice the box
            if (!getObjectsAtPosition(nNP[0], nNP[1]).includes(this.down)) { // If the neighbor is in the correct position (to not get sliced)
                switch (rotateViaPortal(rotateViaPortal(DIRECTION.UP, portalTwo), nP)) { // Remove neighbor's connection to this
                    case DIRECTION.UP:
                        this.down.up = null;
                        break;
                    case DIRECTION.RIGHT:
                        this.down.right = null;
                        break;
                    case DIRECTION.DOWN:
                        this.down.down = null;
                        break;
                    case DIRECTION.LEFT:
                        this.down.left = null;
                        break;
                }
                this.down = null;
            }
        }
        if (this.left != null && !moveStack.includes(this.left)) {
            let portalTwo = getPortalAt(this.x - 1, this.y, DIRECTION.LEFT); // Portal inbetween this and it's neighbor
            let nP; // Portal the the neighbor is going into
            switch (rotateViaPortal(direction, portalTwo)) {
                case DIRECTION.UP:
                    nP = getPortalAt(this.left.x, this.left.y - 1, DIRECTION.UP);
                    break;
                case DIRECTION.RIGHT:
                    nP = getPortalAt(this.left.x + 1, this.left.y, DIRECTION.RIGHT);
                    break;
                case DIRECTION.DOWN:
                    nP = getPortalAt(this.left.x, this.left.y + 1, DIRECTION.DOWN);
                    break;
                case DIRECTION.LEFT:
                    nP = getPortalAt(this.left.x - 1, this.left.y, DIRECTION.LEFT);
                    break;
            }

            this.left.move(rotateViaPortal(direction, portalTwo), moveStack);

            let nNP = getNextPosition(nX, nY, rotateViaPortal(DIRECTION.LEFT, portal)); // The space that the neighbor will be if it doesn't slice the box
            if (!getObjectsAtPosition(nNP[0], nNP[1]).includes(this.left)) { // If the neighbor is in the correct position (to not get sliced)
                switch (rotateViaPortal(rotateViaPortal(DIRECTION.RIGHT, portalTwo), nP)) { // Remove neighbor's connection to this
                    case DIRECTION.UP:
                        this.left.up = null;
                        break;
                    case DIRECTION.RIGHT:
                        this.left.right = null;
                        break;
                    case DIRECTION.DOWN:
                        this.left.down = null;
                        break;
                    case DIRECTION.LEFT:
                        this.left.left = null;
                        break;
                }
                this.left = null;
            }
        }

        let objs = getObjectsAtPosition(nX, nY);
        for (let i = 0; i < objs.length; i++) {
            if (!moveStack.includes(objs[i])) {
                objs[i].move(nDirection, moveStack);
            }
        }

        this.x = nX;
        this.y = nY;

        // Fix neighbor directions due to the portal rotating the square
        if (portal != null) {
            let firstIn;
            let cwOfFirst;
            let lastIn;
            let ccwOfFirst;
            switch (portal.direction) { // Rotate to the down orientation
                case DIRECTION.UP:
                    firstIn = this.down;
                    lastIn = this.up;
                    cwOfFirst = this.left;
                    ccwOfFirst = this.right;
                    break;
                case DIRECTION.RIGHT:
                    firstIn = this.left;
                    lastIn = this.right;
                    cwOfFirst = this.up;
                    ccwOfFirst = this.down;
                    break;
                case DIRECTION.DOWN:
                    firstIn = this.up;
                    lastIn = this.down;
                    cwOfFirst = this.right;
                    ccwOfFirst = this.left;
                    break;
                case DIRECTION.LEFT:
                    firstIn = this.right;
                    lastIn = this.left;
                    cwOfFirst = this.down;
                    ccwOfFirst = this.up;
                    break;
            }
            switch (portal.pair.direction) { // Rotate from the down orientation into the correct orientation
                case DIRECTION.UP:
                    this.up = firstIn;
                    this.right = cwOfFirst;
                    this.down = lastIn;
                    this.left = ccwOfFirst;
                    break;
                case DIRECTION.RIGHT:
                    this.up = ccwOfFirst;
                    this.right = firstIn;
                    this.down = cwOfFirst;
                    this.left = lastIn;
                    break;
                case DIRECTION.DOWN:
                    this.up = lastIn;
                    this.right = ccwOfFirst;
                    this.down = firstIn;
                    this.left = cwOfFirst;
                    break;
                case DIRECTION.LEFT:
                    this.up = cwOfFirst;
                    this.right = lastIn;
                    this.down = ccwOfFirst;
                    this.left = firstIn;
                    break;
            }
        }
    }

    /**
     * Checks if the boxSquare is covering the space
     * @param {int} x X position
     * @param {int} y Y position
     * @param {DIRECTION} direction NOT USED
     * @returns If the boxSquare is occupying the input square
     */
    isOccupying(x, y, direction) {
        return this.x == x && this.y == y;
    }

    /**
     * Draws the boxSquare to the screen
     */
    draw() {
        push();
        translate(this.x * GRID_SIZE, this.y * GRID_SIZE);
        noSmooth();
        if (world[this.y][this.x] == ITEM.PRPL) {
            fill(0, 255, 0);
            image(boxOnPressurePlateTexture, 0, 0, GRID_SIZE, GRID_SIZE);
        } else {
            image(boxTexture, 0, 0, GRID_SIZE, GRID_SIZE);
        }

        if (this.up == null) {
            image(boxEdgeTexture, 0, 0, GRID_SIZE, GRID_SIZE);
        }
        if (this.right == null) {
            push();
            rotate(PI / 2);
            image(boxEdgeTexture, 0, -GRID_SIZE, GRID_SIZE, GRID_SIZE);
            pop();
        }
        if (this.down == null) {
            push();
            rotate(PI);
            image(boxEdgeTexture, -GRID_SIZE, -GRID_SIZE, GRID_SIZE, GRID_SIZE);
            pop();
        }
        if (this.left == null) {
            push();
            rotate(PI * 3 / 2);
            image(boxEdgeTexture, -GRID_SIZE, 0, GRID_SIZE, GRID_SIZE);
            pop();
        }
        pop();
    }
}

/**
 * Class representing a portal
 */
class Portal {
    /**
     * X position
     */
    x;
    /**
     * Y position
     */
    y;
    /**
     * Direction the portal outputs objects (Ex. Enter a down portal going up and exit going down)
     */
    direction;
    /**
     * Portal it outputs to
     */
    pair;
    /**
     * If the texture should be mirrored
     */
    mirrored;

    /**
     * Creates a portal
     * @param {int} x X position
     * @param {int} y Y position
     * @param {DIRECTION} direction Direction the portal outputs objects
     */
    constructor(x, y, direction) {
        this.x = x;
        this.y = y;
        this.direction = direction;
        this.mirrored = false;
    }

    /**
     * Allows objects to move onto the portal's square
     * @param {DIRECTION} direction NOT USED
     * @param {Array} moveStack NOT USED
     * @returns True
     */
    move(direction, moveStack) {
        return true;
    }

    /**
     * Returns if a theoretical object would be going through the portal
     * @param {int} x Ending X position
     * @param {int} y Ending Y position
     * @param {DIRECTION} direction Direction it would be coming from
     * @returns If a theoretical object would be going through the portal
     */
    isOccupying(x, y, direction) {
        switch (this.direction) {
            case DIRECTION.UP:
                return x <= this.x && x - this.x > -3 && this.y == y && direction == DIRECTION.DOWN;
            case DIRECTION.DOWN:
                return x >= this.x && x - this.x < 3 && this.y == y && direction == DIRECTION.UP;
            case DIRECTION.LEFT:
                return this.x == x && y >= this.y && y - this.y < 3 && direction == DIRECTION.RIGHT;
            case DIRECTION.RIGHT:
                return this.x == x && y <= this.y && y - this.y > -3 && direction == DIRECTION.LEFT;
            default:
                return false;
        }
    }

    /**
     * Draws the portal to the screen
     */
    draw() {
        fill(255, 125, 0);
        switch (this.direction) {
            case DIRECTION.UP:
                push();
                translate(this.x * GRID_SIZE, this.y * GRID_SIZE);
                rotate(PI);
                if (this.mirrored) {
                    image(portalMirroredTexture, -GRID_SIZE, 0, GRID_SIZE * 3, GRID_SIZE);
                } else {
                    image(portalTexture, -GRID_SIZE, 0, GRID_SIZE * 3, GRID_SIZE);
                }
                pop();
                break;
            case DIRECTION.RIGHT:
                push();
                translate(this.x * GRID_SIZE, this.y * GRID_SIZE);
                rotate(PI * 3 / 2);
                if (this.mirrored) {
                    image(portalMirroredTexture, -GRID_SIZE, GRID_SIZE, GRID_SIZE * 3, GRID_SIZE);
                } else {
                    image(portalTexture, -GRID_SIZE, GRID_SIZE, GRID_SIZE * 3, GRID_SIZE);
                }
                pop();
                break;
            case DIRECTION.DOWN:
                push();
                translate(this.x * GRID_SIZE, this.y * GRID_SIZE);
                if (this.mirrored) {
                    image(portalMirroredTexture, 0, GRID_SIZE, GRID_SIZE * 3, GRID_SIZE);
                } else {
                    image(portalTexture, 0, GRID_SIZE, GRID_SIZE * 3, GRID_SIZE);
                }
                pop();
                break;
            case DIRECTION.LEFT:
                push();
                translate(this.x * GRID_SIZE, this.y * GRID_SIZE);
                rotate(PI / 2);
                if (this.mirrored) {
                    image(portalMirroredTexture, 0, 0, GRID_SIZE * 3, GRID_SIZE);
                } else {
                    image(portalTexture, 0, 0, GRID_SIZE * 3, GRID_SIZE);
                }
                pop();
                break;
        }
    }
}

function getNextPosition(x, y, direction) {
    let nX;
    let nY;
    let nDirection = direction;
    switch (direction) {
        case DIRECTION.UP:
            nX = x;
            nY = y - 1;
            break;
        case DIRECTION.RIGHT:
            nX = x + 1;
            nY = y;
            break;
        case DIRECTION.DOWN:
            nX = x;
            nY = y + 1;
            break;
        case DIRECTION.LEFT:
            nX = x - 1;
            nY = y;
            break;
        default:
            return false;
    }

    let portal = getPortalAt(nX, nY, direction);
    if (portal != null) {
        let portalOffset;
        switch (portal.direction) {
            case DIRECTION.UP:
                portalOffset = portal.x - nX;
                break;
            case DIRECTION.RIGHT:
                portalOffset = portal.y - nY;
                break;
            case DIRECTION.DOWN:
                portalOffset = nX - portal.x;
                break;
            case DIRECTION.LEFT:
                portalOffset = nY - portal.y ;
                break;
        }

        switch (portal.pair.direction) {
            case DIRECTION.UP:
                nX = portal.pair.x - 2 + portalOffset;
                nY = portal.pair.y - 1;
                nDirection = DIRECTION.UP;
                break;
            case DIRECTION.RIGHT:
                nX = portal.pair.x + 1;
                nY = portal.pair.y - 2 + portalOffset;
                nDirection = DIRECTION.RIGHT;
                break;
            case DIRECTION.DOWN:
                nX = portal.pair.x + 2 - portalOffset;
                nY = portal.pair.y + 1;
                nDirection = DIRECTION.DOWN;
                break;
            case DIRECTION.LEFT:
                nX = portal.pair.x - 1;
                nY = portal.pair.y + 2 - portalOffset;
                nDirection = DIRECTION.LEFT;
                break;
        }
    }
    return [nX, nY, direction];
}

/**
 * Rotates the input direction based on how the portals are rotated
 * @param {DIRECTION} direction Direction to rotate
 * @param {Portal} portal Portal the direction is goin in
 * @returns The direction where it is the same relative angle to the input portal's pair as the input direction is to the input portal
 */
function rotateViaPortal(direction, portal) {
    if (portal == null) {
        return direction;
    }
    if ((portal.direction + 1) % 4 + 1 == portal.pair.direction) {
        return direction;
    }
    if (portal.direction == portal.pair.direction) {
        return (direction + 1) % 4 + 1;
    }
    if (portal.direction % 4 + 1 == portal.pair.direction) {
        return (direction + 2) % 4 + 1;
    }
    if ((portal.direction + 2) % 4 + 1 == portal.pair.direction) {
        return direction % 4 + 1;
    }
}

/**
 * Returns the portal at the input position
 * @param {int} nX X position
 * @param {int} nY Y position
 * @param {DIRECTION} direction Direction to check from
 * @returns The portal an object would be going through
 */
function getPortalAt(nX, nY, direction) {
    for (let i = 0; i < objects.length; i++) {
        if (objects[i].isOccupying(nX, nY, direction) && objects[i] instanceof Portal) {
            return objects[i];
        }
    }
    return null;
}

/**
 * Returns the objects at the input position
 * @param {int} x X position
 * @param {int} y Y position
 * @returns An array of objects
 */
function getObjectsAtPosition(x, y) {
    let objs = [];
    for (let i = 0; i < objects.length; i++) {
        if (objects[i].isOccupying(x, y, DIRECTION.NONE) && !(objects[i] instanceof Portal)) {
            objs.push(objects[i]);
        }
    }
    return objs;
}

/**
 * Sets playerMoveDirection based off input keys
 */
function getInput() {
    if (keyIsDown('KeyW')) {
        if (lastKeyDown != KEY.W) {
            lastKeyDown = KEY.W;
            playerMoveDirection = DIRECTION.UP;
        } else {
            playerMoveDirection = null;
        }
    } else if (keyIsDown('KeyD')) {
        if (lastKeyDown != KEY.D) {
            lastKeyDown = KEY.D;
            playerMoveDirection = DIRECTION.RIGHT;
        } else {
            playerMoveDirection = null;
        }
    } else if (keyIsDown('KeyS')) {
        if (lastKeyDown != KEY.S) {
            lastKeyDown = KEY.S;
            playerMoveDirection = DIRECTION.DOWN;
        } else {
            playerMoveDirection = null;
        }
    } else if (keyIsDown('KeyA')) {
        if (lastKeyDown != KEY.A) {
            lastKeyDown = KEY.A;
            playerMoveDirection = DIRECTION.LEFT;
        } else {
            playerMoveDirection = null;
        }
    } else if (keyIsDown('KeyR')) {
        loadLevel(currentLevel);
        hasWonLevel = false;
    } else if (keyIsDown('KeyO')) {
        if (lastKeyDown != KEY.O) {
            lastKeyDown = KEY.O;
            currentLevel = min(currentLevel + 1, 13);
            loadLevel(currentLevel);
            hasWonLevel = false;
        }
    } else {
        lastKeyDown = KEY.NONE;
        playerMoveDirection = null;
    }
}

/**
 * Runs a frame of the world
 */
function tick() {
    objects[0].hasMoved = false;
    // objects[1].hasMoved = false;
    // objects[2].hasMoved = false;
    // objects[3].hasMoved = false;

    // Player Moves
    if (objects[0].canMove(DIRECTION.NONE, [], [])) {
        objects[0].move(DIRECTION.NONE, []);
    }
    // objects[1].move(DIRECTION.NONE, []);
    // objects[2].move(DIRECTION.NONE, []);
    // objects[3].move(DIRECTION.NONE, []);
}

/**
 * Returns if the level is over
 * @returns If all the presure plates are pressed down
 */
function isLevelOver() {
    for (let row = 0; row < world.length; row++) {
        for (let column = 0; column < world[row].length; column++) {
            if (world[row][column] == ITEM.PRPL) {
                let isPressed = false;
                let objs = getObjectsAtPosition(column, row);
                for (i = 0; i < objs.length; i++) {
                    if (objs[i] instanceof BoxSquare) {
                        isPressed = true;
                        break;
                    }
                }
                if (!isPressed) {
                    return false;
                }
            }
        }
    }
    return true;
}

function loadLevel(num) {
    // Levels:
    // 1: Introduce controls & box pushing
    // 2: Introduce Multi-box, multiple boxes, & all plates must be pressed
    // 3: Introduce OneWays
    // 4: Skewering
    // 5: Portals
    // 6: Portal rotation
    // 7: Portal rotation puzzle
    // 8: Advanced portal rotation
    // 9: Slicing intro 1
    // 10: Slicing intro 2
    // 11: Slicing puzzle 1
    // 12: Slicing puzzle 2
    // 13: Win screen
    if (num == 1) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        objects = [
                new Player(2, 2),
                new BoxSquare(9, 2),
            ];
    } else if (num == 2) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        // Box shape (2 = must cover a plate, 1 = normal, 0 = empty):
        //   2 1 0
        //   0 1 0
        //   2 1 2
        //   0 1 0
        //   0 2 0
        // Top-left corner of the shape starts at (5, 2)
        let b1 = new BoxSquare(5, 2); // 2
        let b2 = new BoxSquare(6, 2); // 1
        let b3 = new BoxSquare(6, 3); // 1
        let b4 = new BoxSquare(5, 4); // 2
        let b5 = new BoxSquare(6, 4); // 1
        let b6 = new BoxSquare(7, 4); // 2
        let b7 = new BoxSquare(6, 5); // 1
        let b8 = new BoxSquare(6, 6); // 1

        b1.right = b2;
        b2.left = b1;
        b2.down = b3;
        b3.up = b2;
        b3.down = b5;
        b5.up = b3;
        b5.left = b4;
        b4.right = b5;
        b5.right = b6;
        b6.left = b5;
        b5.down = b7;
        b7.up = b5;
        b7.down = b8;
        b8.up = b7;

        objects = [
                new Player(2, 6),
                new BoxSquare(2, 3),
                b1, b2, b3, b4, b5, b6, b7, b8,
            ];
    } else if (num == 3) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.LTOW,ITEM.LTOW,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.LTOW,ITEM.LTOW,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.LTOW,ITEM.LTOW,ITEM.LTOW,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.LTOW,ITEM.AIRR,ITEM.LTOW,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.LTOW,ITEM.LTOW,ITEM.LTOW,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        objects = [
                new Player(2, 3),
                new BoxSquare(11, 2),
                new BoxSquare(12, 3),
                new BoxSquare(11, 4),
            ];
    } else if (num == 4) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.DNOW,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.UPOW,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        // "E" box: spine at x = 11 (rows 2-7, the last square is the extra one),
        // tines 2 squares long at rows 2, 4 and 6
        let squares = [];
        for (let y = 2; y <= 7; y++) {
            squares.push(new BoxSquare(10, y));
        }
        for (let y = 2; y <= 6; y += 2) {
            squares.push(new BoxSquare(11, y));
        }

        // Link every pair of neighboring squares
        for (let a of squares) {
            for (let b of squares) {
                if (b.x == a.x + 1 && b.y == a.y) {
                    a.right = b;
                    b.left = a;
                }
                if (b.x == a.x && b.y == a.y + 1) {
                    a.down = b;
                    b.up = a;
                }
            }
        }

        objects = [
                new Player(11, 8),
                ...squares,
            ];
    } else if (num == 5) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        // Portals inset into the dividing wall at x = 7 (the wall cells stay ITEM.WALL).
        // The left-facing portal covers rows 1-3 on the left side of the wall.
        // The right-facing portal's y is 2 more, so it covers rows 1-3 on the right side.
        let p1 = new Portal(8, 2, DIRECTION.LEFT);
        let p2 = new Portal(8, 4, DIRECTION.RIGHT);
        p1.mirrored = true;
        p1.pair = p2;
        p2.pair = p1;
        let p3 = new Portal(8, 8, DIRECTION.LEFT);
        let p4 = new Portal(8, 10, DIRECTION.RIGHT);
        p3.mirrored = true;
        p3.pair = p4;
        p4.pair = p3;

        // Plus-shaped box, 3 squares high, starting below the portal rows:
        //   . X .
        //   X X X
        //   . X .
        let up = new BoxSquare(13, 8);
        let left = new BoxSquare(12, 9);
        let center = new BoxSquare(13, 9);
        let right = new BoxSquare(14, 9);
        let down = new BoxSquare(13, 10);

        center.up = up;
        up.down = center;
        center.left = left;
        left.right = center;
        center.right = right;
        right.left = center;
        center.down = down;
        down.up = center;

        objects = [
                new Player(3, 6),
                p1, p2, p3, p4,
                up, left, center, right, down,
            ];
    } else if (num == 6) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        // The 3x3 wall block is rows 7-9, columns 10-12.
        // Left-facing portal on its left edge (faces room 1),
        // up-facing portal on its top edge (faces room 2).
        let p1 = new Portal(11, 2, DIRECTION.LEFT);
        let p2 = new Portal(12, 5, DIRECTION.DOWN);
        p1.mirrored = true;
        p1.pair = p2;
        p2.pair = p1;

        // T piece lying flat (bar on the bottom, stem on top):
        //   . X .
        //   X X X
        let left = new BoxSquare(6, 3);
        let middle = new BoxSquare(7, 3);
        let right = new BoxSquare(8, 3);
        let stem = new BoxSquare(7, 2);

        middle.left = left;
        left.right = middle;
        middle.right = right;
        right.left = middle;
        middle.up = stem;
        stem.down = middle;

        objects = [
                new Player(2, 3),
                p1, p2,
                left, middle, right, stem,
            ];
    } else if (num == 7) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.PRPL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.PRPL,ITEM.PRPL,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.PRPL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.PRPL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.PRPL,ITEM.PRPL,ITEM.PRPL,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];
        
        let p1 = new Portal(5, 0, DIRECTION.DOWN);
        let p2 = new Portal(0, 7, DIRECTION.RIGHT);
        p2.mirrored = true;
        p1.pair = p2;
        p2.pair = p1;

        let p3 = new Portal(7, 12, DIRECTION.UP);
        let p4 = new Portal(12, 5, DIRECTION.LEFT);
        p4.mirrored = true;
        p3.pair = p4;
        p4.pair = p3;

        let i1 = new BoxSquare(9, 2);
        let i2 = new BoxSquare(9, 3);
        let i3 = new BoxSquare(9, 4);
        let i4 = new BoxSquare(9, 5);
        i1.down = i2;
        i2.up = i1;
        i2.down = i3;
        i3.up = i2;
        i3.down = i4;
        i4.up = i3;

        let l1 = new BoxSquare(7, 5);
        let l2 = new BoxSquare(7, 6);
        let l3 = new BoxSquare(7, 7);
        let l4 = new BoxSquare(6, 7);
        l1.down = l2;
        l2.up = l1;
        l2.down = l3;
        l3.up = l2;
        l3.left = l4;
        l4.right = l3;

        let a1 = new BoxSquare(4, 3);
        let a2 = new BoxSquare(5, 3);
        let a3 = new BoxSquare(6, 3);
        let a4 = new BoxSquare(4, 4);
        let a5 = new BoxSquare(5, 4);
        let a6 = new BoxSquare(4, 5);
        a1.right = a2;
        a1.down = a4;
        a2.left = a1;
        a2.right = a3;
        a2.down = a5;
        a3.left = a2;
        a4.up = a1;
        a4.right = a5;
        a4.down = a6;
        a5.up = a2;
        a5.left = a4;
        a6.up = a4;

        let u1 = new BoxSquare(5, 7);
        let u2 = new BoxSquare(4, 7);
        let u3 = new BoxSquare(4, 8);
        let u4 = new BoxSquare(4, 9);
        let u5 = new BoxSquare(5, 9);
        u1.left = u2;
        u2.right = u1;
        u2.down = u3;
        u3.up = u2;
        u3.down = u4;
        u4.up = u3;
        u4.right = u5;
        u5.left = u4;

        let t1 = new BoxSquare(9, 7);
        let t2 = new BoxSquare(10, 7);
        let t3 = new BoxSquare(11, 7);
        let t4 = new BoxSquare(10, 8);
        let t5 = new BoxSquare(10, 9);
        t1.right = t2;
        t2.left = t1;
        t2.right = t3;
        t2.down = t4;
        t3.left = t2;
        t4.up = t2;
        t4.down = t5;
        t5.up = t4;

        objects = [
            new Player(6, 6),
            p1, p2,
            p3, p4,
            i1, i2, i3, i4,
            l1, l2, l3, l4,
            a1, a2, a3, a4, a5, a6,
            u1, u2, u3, u4, u5,
            t1, t2, t3, t4, t5,
        ]
    } else if (num == 8) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        let p1 = new Portal(2, 0, DIRECTION.DOWN);
        let p2 = new Portal(7, 3, DIRECTION.LEFT);
        p1.mirrored = true;
        p1.pair = p2;
        p2.pair = p1;
        
        let b1 = new BoxSquare(1, 4);
        let b2 = new BoxSquare(2, 4);
        let b3 = new BoxSquare(2, 3);
        let b4 = new BoxSquare(3, 4);
        let b5 = new BoxSquare(2, 5);
        let b6 = new BoxSquare(1, 3);
        b1.right = b2;
        b1.up = b6;
        b2.left = b1;
        b2.up = b3;
        b2.right = b4;
        b2.down = b5;
        b3.down = b2;
        b3.left = b6;
        b4.left = b2;
        b5.up = b2;
        b6.down = b1;
        b6.right = b3;

        let b9  = new BoxSquare(5, 2);
        let b10 = new BoxSquare(4, 2);
        let b11 = new BoxSquare(4, 3);
        let b12 = new BoxSquare(4, 4);
        let b13 = new BoxSquare(4, 5);
        b9.left = b10;
        b10.right = b9;
        b10.down = b11;
        b11.up = b10;
        b11.down = b12;
        b12.up = b11;
        b12.down = b13;
        b13.up = b12;

        objects = [
            new Player(3, 3),
            p1, p2,
            b1, b2, b3, b4, b5, b6,
            b9, b10, b11, b12, b13,
            ];
    } else if (num == 9) {
         world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.PRPL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.PRPL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.PRPL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        let p1 = new Portal(9, 2, DIRECTION.LEFT);
        let p2 = new Portal(0, 3, DIRECTION.RIGHT);
        p1.mirrored = true;
        p1.pair = p2;
        p2.pair = p1;

        let b1 = new BoxSquare(5, 2);
        let b2 = new BoxSquare(5, 3);
        let b3 = new BoxSquare(5, 4);
        let b4 = new BoxSquare(5, 5);
        let b5 = new BoxSquare(5, 6);
        let b6 = new BoxSquare(5, 7);
        b1.down = b2;
        b2.up = b1;
        b2.down = b3;
        b3.up = b2;
        b3.down = b4;
        b4.up = b3;
        b4.down = b5;
        b5.up = b4;
        b5.down = b6;
        b6.up = b5;

        objects = [
                new Player(2, 6),
                p1, p2,
                b1, b2, b3, b4, b5, b6,
            ];
    } else if (num == 10) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.RTOW,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.LTOW,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.PRPL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];

        // Pair 1: wall portal on the left wall (rows 5-7), ceiling portal above it (columns 1-3)
        let p1 = new Portal(6, 7, DIRECTION.UP);
        let p2 = new Portal(4, 2, DIRECTION.DOWN);
        p1.mirrored = true;
        p1.pair = p2;
        p2.pair = p1;

        // Pair 2: wall portal on the pillar at x = 10 (rows 5-7), ceiling portal above it (columns 10-12)
        let p3 = new Portal(15, 7, DIRECTION.UP);
        let p4 = new Portal(13, 2, DIRECTION.DOWN);
        p3.mirrored = true;
        p3.pair = p4;
        p4.pair = p3;

        // S piece 1: horizontal, halfway through pair 1
        //   . X X     (T1, T2) row 6
        //   X X .     (B1, B2) row 7
        // B1 has already come out of the ceiling portal; T1, B2 and T2 are still in the room.
        let s1B1 = new BoxSquare(3, 3);
        let s1T1 = new BoxSquare(4, 6);
        let s1T2 = new BoxSquare(5, 6);
        let s1B2 = new BoxSquare(4, 3);

        s1T1.right = s1T2;
        s1T2.left = s1T1;
        s1T1.down = s1B2;
        s1B2.up = s1T1;
        s1B2.left = s1B1;
        s1B1.right = s1B2;

        // S piece 2: horizontal, free standing in the right chamber
        //   . X X     (T1, T2) row 6
        //   X X .     (B1, B2) row 7
        let s2B1 = new BoxSquare(13, 5);
        let s2B2 = new BoxSquare(14, 5);
        let s2T1 = new BoxSquare(14, 4);
        let s2T2 = new BoxSquare(15, 4);

        s2B1.right = s2B2;
        s2B2.left = s2B1;
        s2B2.up = s2T1;
        s2T1.down = s2B2;
        s2T1.right = s2T2;
        s2T2.left = s2T1;

        objects = [
                new Player(2, 5),
                p1, p2, p3, p4,
                s1B1, s1T1, s1T2, s1B2,
                s2B1, s2B2, s2T1, s2T2,
            ];
    } else if (num == 11) {
        const W = ITEM.WALL;
        const A = ITEM.AIRR;
        const P = ITEM.PRPL;

        world = [
                [W,W,W,W,W,W,W,W,W,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,A,A,P,P,P,P,A,A,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,W,W,W,A,A,W,W,W,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,A,A,A,A,A,A,A,A,W],
                [W,W,W,W,W,W,W,W,W,W],
                ];

        // Portals inset into the side walls, centered on the bottom room (rows 8-10).
        // The left wall portal faces right and the right wall portal faces left.
        let p1 = new Portal(0, 9, DIRECTION.RIGHT);
        let p2 = new Portal(9, 7, DIRECTION.LEFT);
        p2.mirrored = true;
        p1.pair = p2;
        p2.pair = p1;

        // 1x4 vertical box pressed against the left wall, rows 7-10
        let boxSquares = [];
        for (let x = 3; x <= 6; x++) {
            boxSquares.push(new BoxSquare(x, 7));
        }
        for (let i = 0; i < boxSquares.length - 1; i++) {
            boxSquares[i].right = boxSquares[i + 1];
            boxSquares[i + 1].left = boxSquares[i];
        }

        objects = [
                new Player(3, 11),
                p1, p2,
                ...boxSquares,
            ];
    } else if (num == 12) {
        const W = ITEM.WALL;
        const A = ITEM.AIRR;
        const P = ITEM.PRPL;
        const L = ITEM.LTOW;

        world = [
                [W,W,W,W,W,W,W,W,W,W,W,W],
                [W,A,A,A,A,A,A,A,A,A,A,W],
                [W,A,A,A,A,A,A,A,A,A,A,W],
                [W,A,W,A,A,A,A,A,A,W,A,W],
                [W,A,W,A,A,A,A,A,A,W,A,W],
                [W,A,W,A,A,A,A,A,A,W,A,W],
                [W,A,A,A,A,A,A,A,A,A,A,W],
                [W,A,A,A,A,A,A,A,A,A,A,W],
                [W,W,W,W,A,A,A,A,A,A,A,W],
                [W,A,A,L,A,A,A,A,A,A,A,W],
                [W,P,A,L,A,A,A,A,A,A,A,W],
                [W,P,P,W,A,A,A,A,A,A,P,W],
                [W,W,W,W,W,W,W,W,W,W,W,W],
                ];
        
        let p1 = new Portal(2, 5, DIRECTION.RIGHT);
        let p2 = new Portal(9, 3, DIRECTION.LEFT);
        p2.mirrored = true;
        p1.pair = p2;
        p2.pair = p1;

        let b1 = new BoxSquare(5, 4);
        let b2 = new BoxSquare(5, 5);
        let b3 = new BoxSquare(6, 5);
        let b4 = new BoxSquare(6, 4);
        b1.down = b2;
        b1.right = b4
        b2.up = b1;
        b2.right = b3;
        b3.left = b2;
        b3.up = b4;
        b4.down = b3;
        b4.left = b1;

        objects = [
            new Player(6, 9),
            p1, p2,
            b1, b2, b3, b4,
            ];
    } else if (num == 13) {
        world = [
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
                [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
                ];
        objects = [
            new Player(18, 8),
        ];
    }
}

async function setup() {

    wallTexture = await loadImage('assets\\wall.png');
    boxTexture = await loadImage('assets\\box.png');
    boxEdgeTexture = await loadImage('assets\\boxEdge.png');
    boxOnPressurePlateTexture = await loadImage('assets\\boxOnPressurePlate.png');
    pressurePlateTexture = await loadImage('assets\\pressurePlate.png');
    onewayTexture = await loadImage('assets\\oneway.png');
    groundTexture = await loadImage('assets\\ground.png');
    portalTexture = await loadImage('assets\\portal.png');
    portalMirroredTexture = await loadImage('assets\\portalMirrored.png');
    playerTexture = await loadImage('assets\\player.png');
    backgroundTexture = await loadImage('assets\\background.png');

    createCanvas(windowWidth, windowHeight - 4);

    world = [
            [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
            [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
            [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
            [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
            [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
            [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.UPOW,ITEM.RTOW,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
            [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.LTOW,ITEM.DNOW,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
            [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
            [ITEM.WALL,ITEM.AIRR,ITEM.AIRR,ITEM.PRPL,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.AIRR,ITEM.WALL],
            [ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL,ITEM.WALL],
            ];
    
    let p1 = new Portal(3, 0, DIRECTION.DOWN);
    let p2 = new Portal(0, 6, DIRECTION.RIGHT);
    p1.pair = p2;
    p2.pair = p1;

    let b1 = new BoxSquare(2, 2);
    let b2 = new BoxSquare(2, 3);
    let b3 = new BoxSquare(3, 3);
    let b4 = new BoxSquare(3, 2);
    b1.down = b2;
    b1.right = b4
    b2.up = b1;
    b2.right = b3;
    b3.left = b2;
    b3.up = b4;
    b4.down = b3;
    b4.left = b1;


    objects = [
            new Player(4, 5), 
            p1, p2,
            b1, 
            b2, 
            b3, 
            b4,
        ];

    currentLevel = 1;
    loadLevel(currentLevel);

    GRID_SIZE = min(windowWidth / 25, windowHeight / 14);
    hasWonLevel = false;
}

function draw() {
    noSmooth();
    background(0);

    getInput();

    
    if (playerMoveDirection != null) {
        tick();
        if (hasWonLevel) {
            currentLevel++;
            loadLevel(currentLevel);
            hasWonLevel = false;
        }
    }

    let s = max(windowWidth / 2, windowHeight);

    image(backgroundTexture, -max((windowHeight - windowWidth / 2) / 2, 0), -max((windowWidth / 2 - windowHeight) / 2, 0), 2 * s, s);

    if (currentLevel == 1) {
        fill(255);
        textSize(GRID_SIZE / 2);
        textAlign(LEFT);
        text("WASD to move\nR to reset the level\nO to skip level", 0, 0, windowWidth, windowHeight);
    }

    push();
    translate((windowWidth - GRID_SIZE * world[0].length) * 0.5, (windowHeight - GRID_SIZE * world.length) * 0.5)

    // Draw World
    for (let row = 0; row < world.length; row++) {
        for (let column = 0; column < world[row].length; column++) {
            switch (world[row][column]) {
                case ITEM.AIRR:
                    image(groundTexture, column * GRID_SIZE, row * GRID_SIZE, GRID_SIZE, GRID_SIZE);
                    break;
                case ITEM.WALL: 
                    noSmooth();
                    image(wallTexture, column * GRID_SIZE, row * GRID_SIZE, GRID_SIZE, GRID_SIZE);
                    break;
                case ITEM.PRPL:
                    fill(0, 0, 255);
                    noSmooth();
                    image(pressurePlateTexture, column * GRID_SIZE, row * GRID_SIZE, GRID_SIZE, GRID_SIZE);
                    break;
                case ITEM.UPOW:
                    push();
                    translate(column * GRID_SIZE, row * GRID_SIZE);
                    image(onewayTexture, 0, 0, GRID_SIZE, GRID_SIZE);
                    pop();
                    break;
                case ITEM.RTOW:
                    push();
                    translate(column * GRID_SIZE, row * GRID_SIZE);
                    rotate(PI / 2);
                    image(onewayTexture, 0, -GRID_SIZE, GRID_SIZE, GRID_SIZE);
                    pop();
                    break;
                case ITEM.DNOW:
                    push();
                    translate(column * GRID_SIZE, row * GRID_SIZE);
                    rotate(PI);
                    image(onewayTexture, -GRID_SIZE, -GRID_SIZE, GRID_SIZE, GRID_SIZE);
                    pop();
                    break;
                case ITEM.LTOW:
                    push();
                    translate(column * GRID_SIZE, row * GRID_SIZE);
                    rotate(PI * 3 / 2);
                    image(onewayTexture, -GRID_SIZE, 0, GRID_SIZE, GRID_SIZE);
                    pop();
                    break;
                default:
                    break;
            }
        }
    }

    // Draw Objects
    for (let i = objects.length - 1; i > 0; i--) {
        if (!(objects[i] instanceof Portal)) {
            objects[i].draw();
        }
    }
    objects[0].draw(); // Draw player
    for (let i = objects.length - 1; i > 0; i--) { // Draw portals
        if (objects[i] instanceof Portal) {
            objects[i].draw();
        }
    }
    pop();

    if (isLevelOver()) {
        textAlign(RIGHT);
        fill(25, 255, 50);
        textSize(GRID_SIZE);
        text("You Beat The Level!", 0, 0, windowWidth, windowHeight);
        fill(255);
        textSize(GRID_SIZE / 3);
        text("Press W, A, S, or D to continue", 0, GRID_SIZE, windowWidth, windowHeight);
        hasWonLevel = true;
    }
}