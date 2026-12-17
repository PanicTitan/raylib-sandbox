/**********************************************************************************************
*
*   examples - the scripts offered in the editor's dropdown
*
*   ADD AN EXAMPLE: append one { id, group, title, code } entry below (that is all: the dropdown
*   is built from this list). Scripts are plain JavaScript in a raylib-C style:
*
*       function main() {
*           InitWindow(800, 450, "title");
*           while (!WindowShouldClose()) { BeginDrawing(); ... EndDrawing(); }   // runs once per frame
*           CloseWindow();                                                       // runs on stop/reset
*       }
*
*   Everything after the loop is the example's cleanup. Resources are also freed automatically
*   on every re-run, so forgetting an Unload*() is safe.
*
**********************************************************************************************/

/** @typedef {{ id: string, group: string, title: string, code: string }} Example */

/** @type {Example[]} */
const EXAMPLES = [

    //------------------------------------------------------------------------------
    // Basics
    //------------------------------------------------------------------------------
    {
        id: 'input',
        group: 'Basics',
        title: 'Input',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [core] example - input keys");

    let ballPosition = { x: screenWidth / 2, y: screenHeight / 2 };
    const speed = 4.0;
    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        if (IsKeyDown(KEY_RIGHT)) ballPosition.x += speed;
        if (IsKeyDown(KEY_LEFT))  ballPosition.x -= speed;
        if (IsKeyDown(KEY_UP))    ballPosition.y -= speed;
        if (IsKeyDown(KEY_DOWN))  ballPosition.y += speed;

        BeginDrawing();
            ClearBackground(RAYWHITE);
            DrawText("move the ball with arrow keys", 10, 10, 20, DARKGRAY);
            DrawCircleV(ballPosition, 50, MAROON);
            DrawFPS(10, 40);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'shapes',
        group: 'Basics',
        title: 'Shapes',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shapes] example - basic shapes");
    SetTargetFPS(60);

    let rotation = 0;

    while (!WindowShouldClose()) {
        rotation += 60 * GetFrameTime();

        BeginDrawing();
            ClearBackground(RAYWHITE);
            DrawText("some basic shapes available on raylib", 20, 20, 20, DARKGRAY);

            DrawCircle(screenWidth / 4, 120, 35, DARKBLUE);
            DrawCircleGradient({ x: screenWidth / 4, y: 220 }, 60, GREEN, SKYBLUE);
            DrawCircleLines(screenWidth / 4, 340, 40, DARKBLUE);

            DrawRectangle(screenWidth / 4 * 2 - 60, 100, 120, 60, RED);
            DrawRectangleGradientH(screenWidth / 4 * 2 - 90, 170, 180, 130, MAROON, GOLD);
            DrawRectangleLines(screenWidth / 4 * 2 - 40, 320, 80, 60, ORANGE);

            DrawTriangle(
                { x: screenWidth / 4 * 3, y: 80 },
                { x: screenWidth / 4 * 3 - 60, y: 150 },
                { x: screenWidth / 4 * 3 + 60, y: 150 },
                VIOLET
            );

            DrawPoly({ x: screenWidth / 4 * 3, y: 320 }, 6, 60, rotation, BROWN);
            DrawLine(18, 42, screenWidth - 18, 42, BLACK);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'textures',
        group: 'Basics',
        title: 'Procedural Textures',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [textures] example - procedural images");

    const checked = GenImageChecked(128, 128, 16, 16, RED, RAYWHITE);
    const gradient = GenImageGradientLinear(128, 128, 0, GOLD, SKYBLUE);
    const noise = GenImageWhiteNoise(128, 128, 0.5);
    const cellular = GenImageCellular(128, 128, 16);

    const textures = [
        LoadTextureFromImage(checked),
        LoadTextureFromImage(gradient),
        LoadTextureFromImage(noise),
        LoadTextureFromImage(cellular),
    ];

    UnloadImage(checked);
    UnloadImage(gradient);
    UnloadImage(noise);
    UnloadImage(cellular);

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        BeginDrawing();
            ClearBackground(RAYWHITE);
            DrawText("Procedurally generated textures (GenImage* -> LoadTextureFromImage)", 10, 10, 16, DARKGRAY);

            DrawTexture(textures[0], 40, 60, WHITE);
            DrawTexture(textures[1], 220, 60, WHITE);
            DrawTexture(textures[2], 400, 60, WHITE);
            DrawTexture(textures[3], 580, 60, WHITE);

            DrawText("Checked", 40, 195, 14, GRAY);
            DrawText("Gradient", 220, 195, 14, GRAY);
            DrawText("White noise", 400, 195, 14, GRAY);
            DrawText("Cellular", 580, 195, 14, GRAY);
            DrawFPS(10, 420);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'collision',
        group: 'Basics',
        title: 'Collision',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shapes] example - collision area");

    let boxA = { x: 10, y: screenHeight / 2 - 50, width: 200, height: 100 };
    let boxASpeedX = 4;
    const boxB = { x: screenWidth / 2 - 30, y: screenHeight / 2 - 30, width: 60, height: 60 };
    let collision = false;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        boxA.x += boxASpeedX;
        if ((boxA.x + boxA.width) >= screenWidth || boxA.x <= 0) boxASpeedX *= -1;

        collision = CheckCollisionRecs(boxA, boxB);

        BeginDrawing();
            ClearBackground(RAYWHITE);
            DrawRectangleRec(boxA, GOLD);
            DrawRectangleRec(boxB, BLUE);

            if (collision) {
                const rec = GetCollisionRec(boxA, boxB);
                DrawText("COLLISION!", screenWidth / 2 - 65, 15, 20, RED);
                DrawRectangleRec(rec, LIME);
                DrawText("Collision Area: " + rec.x + ", " + rec.y + ", " + rec.width + ", " + rec.height, 10, screenHeight - 25, 14, BLACK);
            }
            DrawFPS(10, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'models3d',
        group: 'Basics',
        title: '3D Shapes',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [models] example - geometric shapes");

    let camera = {
        position: { x: 0, y: 10, z: 10 },
        target: { x: 0, y: 0, z: 0 },
        up: { x: 0, y: 1, z: 0 },
        fovy: 45,
        projection: CAMERA_PERSPECTIVE,
    };
    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_ORBITAL);

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                DrawCube({ x: -4, y: 0, z: 2 }, 2, 5, 2, RED);
                DrawCubeWires({ x: -4, y: 0, z: 2 }, 2, 5, 2, GOLD);
                DrawCubeWires({ x: -4, y: 0, z: -2 }, 3, 6, 2, MAROON);

                DrawSphere({ x: -1, y: 0, z: -2 }, 1, GREEN);
                DrawSphereWires({ x: 1, y: 0, z: 2 }, 2, 16, 16, LIME);

                DrawCylinder({ x: 4, y: 0, z: -2 }, 1, 2, 3, 6, SKYBLUE);
                DrawCylinderWires({ x: 4, y: 0, z: -2 }, 1, 2, 3, 6, DARKBLUE);
                DrawGrid(10, 1);
            EndMode3D();

            DrawText("Camera orbits automatically", 10, 10, 16, DARKGRAY);
            DrawFPS(10, screenHeight - 30);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'rendertexture',
        group: 'Basics',
        title: 'Render Texture',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [textures] example - render texture");

    const target = LoadRenderTexture(screenWidth / 2, screenHeight / 2);
    let rotation = 0;
    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        rotation += 90 * GetFrameTime();

        BeginTextureMode(target);
            ClearBackground(RAYWHITE);
            DrawRectanglePro(
                { x: target.texture.width / 2, y: target.texture.height / 2, width: 100, height: 100 },
                { x: 50, y: 50 }, rotation, RED
            );
            DrawText("Rendered off-screen", 10, 10, 14, DARKGRAY);
        EndTextureMode();

        BeginDrawing();
            ClearBackground(DARKGRAY);
            DrawText("BeginTextureMode() / EndTextureMode() demo", 10, screenHeight - 30, 16, RAYWHITE);
            DrawTexturePro(
                target.texture,
                { x: 0, y: 0, width: target.texture.width, height: -target.texture.height },
                { x: 0, y: 0, width: screenWidth, height: screenHeight },
                { x: 0, y: 0 }, 0, WHITE
            );
            DrawFPS(10, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'shaderInline',
        group: 'Basics',
        title: 'Shader (Inline)',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shaders] example - inline shader");

    const checked = GenImageChecked(128, 128, 16, 16, MAROON, RAYWHITE);
    const texture = LoadTextureFromImage(checked);
    UnloadImage(checked);

    const fsCode = \`
        #version 100
        precision mediump float;
        varying vec2 fragTexCoord;
        varying vec4 fragColor;
        uniform sampler2D texture0;
        uniform vec4 colDiffuse;
        uniform float time;

        void main() {
            vec2 uv = fragTexCoord;
            uv.y += sin(uv.x * 10.0 + time * 3.0) * 0.03;
            uv.x += sin(uv.y * 10.0 + time * 2.0) * 0.02;
            vec4 texelColor = texture2D(texture0, uv);
            gl_FragColor = texelColor * colDiffuse * fragColor;
        }
    \`;

    const waveShader = LoadShaderFromMemory("", fsCode);
    const timeLoc = GetShaderLocation(waveShader, "time");

    let time = 0;
    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        time += GetFrameTime();
        SetShaderValueFloat(waveShader, timeLoc, time);

        BeginDrawing();
            ClearBackground(RAYWHITE);
            DrawText("Inline shader (LoadShaderFromMemory) - wave distortion", 10, 10, 16, DARKGRAY);

            BeginShaderMode(waveShader);
                DrawTexture(texture, screenWidth / 2 - 64, screenHeight / 2 - 64, WHITE);
            EndShaderMode();

            DrawFPS(10, screenHeight - 30);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'shaderFile',
        group: 'Basics',
        title: 'Shader (From File)',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shaders] example - shader from file");

    const texture = LoadTexture("resources/logo.png");
    const waveShader = LoadShader("", "resources/shaders/wave.fs");
    const timeLoc = GetShaderLocation(waveShader, "time");

    let time = 0;
    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        time += GetFrameTime();
        SetShaderValueFloat(waveShader, timeLoc, time);

        BeginDrawing();
            ClearBackground(RAYWHITE);
            DrawText("Shader + texture loaded from resources/ (LoadShader / LoadTexture)", 10, 10, 16, DARKGRAY);

            BeginShaderMode(waveShader);
                DrawTexture(texture, screenWidth / 2 - texture.width / 2, screenHeight / 2 - texture.height / 2, WHITE);
            EndShaderMode();

            DrawFPS(10, screenHeight - 30);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'lighting',
        group: 'Basics',
        title: 'Basic Lighting',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;

    SetConfigFlags(FLAG_MSAA_4X_HINT);
    InitWindow(screenWidth, screenHeight, "raylib [shaders] example - basic lighting");

    let camera = {
        position: { x: 2.0, y: 4.0, z: 6.0 },
        target: { x: 0.0, y: 0.5, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    const vsCode = \`
        #version 100
        attribute vec3 vertexPosition;
        attribute vec2 vertexTexCoord;
        attribute vec3 vertexNormal;
        attribute vec4 vertexColor;

        uniform mat4 mvp;
        uniform mat4 matModel;
        uniform mat4 matNormal;

        varying vec3 fragPosition;
        varying vec2 fragTexCoord;
        varying vec4 fragColor;
        varying vec3 fragNormal;

        void main() {
            fragPosition = vec3(matModel * vec4(vertexPosition, 1.0));
            fragTexCoord = vertexTexCoord;
            fragColor = vertexColor;
            fragNormal = normalize(vec3(matNormal * vec4(vertexNormal, 1.0)));
            gl_Position = mvp * vec4(vertexPosition, 1.0);
        }
    \`;

    const fsCode = \`
        #version 100
        precision mediump float;

        varying vec3 fragPosition;
        varying vec2 fragTexCoord;
        varying vec4 fragColor;
        varying vec3 fragNormal;

        uniform vec4 colDiffuse;

        #define MAX_LIGHTS 4
        #define LIGHT_DIRECTIONAL 0
        #define LIGHT_POINT 1

        struct Light {
            int enabled;
            int type;
            vec3 position;
            vec3 target;
            vec4 color;
        };

        uniform Light lights[MAX_LIGHTS];
        uniform vec4 ambient;
        uniform vec3 viewPos;

        void main() {
            vec4 texelColor = colDiffuse * fragColor;
            vec3 lightDot = vec3(0.0);
            vec3 normal = normalize(fragNormal);
            vec3 viewD = normalize(viewPos - fragPosition);
            vec3 specular = vec3(0.0);

            for (int i = 0; i < MAX_LIGHTS; i++) {
                if (lights[i].enabled == 1) {
                    vec3 light = vec3(0.0);
                    if (lights[i].type == LIGHT_DIRECTIONAL) {
                        light = -normalize(lights[i].target - lights[i].position);
                    }
                    if (lights[i].type == LIGHT_POINT) {
                        light = normalize(lights[i].position - fragPosition);
                    }
                    float NdotL = max(dot(normal, light), 0.0);
                    lightDot += lights[i].color.rgb * NdotL;

                    if (NdotL > 0.0) {
                        vec3 reflected = reflect(-light, normal);
                        float specCo = pow(max(dot(viewD, reflected), 0.0), 16.0);
                        specular += lights[i].color.rgb * specCo;
                    }
                }
            }

            vec3 finalColor = (texelColor.rgb * (ambient.rgb + lightDot)) + specular;
            gl_FragColor = vec4(finalColor, texelColor.a);
        }
    \`;

    const shader = LoadShaderFromMemory(vsCode, fsCode);
    shader.locs[SHADER_LOC_VECTOR_VIEW] = GetShaderLocation(shader, "viewPos");

    const ambientLoc = GetShaderLocation(shader, "ambient");
    SetShaderValueVec4(shader, ambientLoc, { x: 0.1, y: 0.1, z: 0.1, w: 1.0 });

    const lights = [
        CreateLight(LIGHT_POINT, { x: -2, y: 1, z: -2 }, Vector3Zero(), YELLOW, shader),
        CreateLight(LIGHT_POINT, { x: 2, y: 1, z: 2 }, Vector3Zero(), RED, shader),
        CreateLight(LIGHT_POINT, { x: -2, y: 1, z: 2 }, Vector3Zero(), GREEN, shader),
        CreateLight(LIGHT_POINT, { x: 2, y: 1, z: -2 }, Vector3Zero(), BLUE, shader)
    ];

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_ORBITAL);

        SetShaderValueVec3(shader, shader.locs[SHADER_LOC_VECTOR_VIEW], camera.position);

        if (IsKeyPressed(KEY_Y)) lights[0].enabled = !lights[0].enabled;
        if (IsKeyPressed(KEY_R)) lights[1].enabled = !lights[1].enabled;
        if (IsKeyPressed(KEY_G)) lights[2].enabled = !lights[2].enabled;
        if (IsKeyPressed(KEY_B)) lights[3].enabled = !lights[3].enabled;

        for (let i = 0; i < MAX_LIGHTS; i++) {
            UpdateLightValues(shader, lights[i]);
        }

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                BeginShaderMode(shader);
                    DrawPlane(Vector3Zero(), { x: 10.0, y: 10.0 }, WHITE);
                    DrawCube(Vector3Zero(), 2.0, 4.0, 2.0, WHITE);
                EndShaderMode();

                for (let i = 0; i < MAX_LIGHTS; i++) {
                    if (lights[i].enabled) {
                        DrawSphereEx(lights[i].position, 0.2, 8, 8, lights[i].color);
                    } else {
                        DrawSphereWires(lights[i].position, 0.2, 8, 8, ColorAlpha(lights[i].color, 0.3));
                    }
                }
                DrawGrid(10, 1.0);
            EndMode3D();

            DrawFPS(10, 10);
            DrawText("Use keys [Y][R][G][B] to toggle lights", 10, 40, 20, DARKGRAY);
        EndDrawing();
    }

    UnloadShader(shader);
    CloseWindow();
}`
    },
    {
        id: 'modelAnim',
        group: 'Basics',
        title: 'Model Animation',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [models] example - loading iqm");

    let camera = {
        position: { x: 10.0, y: 10.0, z: 10.0 },
        target: { x: 0.0, y: 4.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    const model = LoadModel("resources/models/iqm/guy.iqm");
    const texture = LoadTexture("resources/models/iqm/guytex.png");

    model.materials[0].maps[MATERIAL_MAP_DIFFUSE].texture = texture;

    const anims = LoadModelAnimations("resources/models/iqm/guyanim.iqm");
    let animIndex = 0;
    let animCurrentFrame = 0.0;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_ORBITAL);

        if (anims && anims.length > 0) {
            animCurrentFrame += 1.0;
            UpdateModelAnimation(model, anims[animIndex], animCurrentFrame);
            if (animCurrentFrame >= anims[animIndex].keyframeCount) animCurrentFrame = 0;
        }

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                DrawModelEx(model, { x: 0, y: 0, z: 0 }, { x: 1.0, y: 0.0, z: 0.0 }, -90.0, { x: 1.0, y: 1.0, z: 1.0 }, WHITE);
                DrawGrid(10, 1.0);
            EndMode3D();

            const animName = (anims && anims.length > 0) ? anims[animIndex].name : "No animation loaded";
            DrawText("Current animation: " + animName, 10, 10, 20, MAROON);
            DrawFPS(10, screenHeight - 30);
        EndDrawing();
    }

    UnloadTexture(texture);
    UnloadModel(model);
    CloseWindow();
}`
    },
    {
        id: 'voxels',
        group: 'Basics',
        title: 'Voxel World',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    const WORLD_SIZE = 8;
    InitWindow(screenWidth, screenHeight, "raylib [models] example - basic voxel");

    DisableCursor(); // Request pointer lock on canvas click

    let camera = {
        position: { x: -2.0, y: 2.0, z: -2.0 },
        target: { x: 0.0, y: 0.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    const cubeMesh = GenMeshCube(1.0, 1.0, 1.0);
    const cubeModel = LoadModelFromMesh(cubeMesh);

    cubeModel.materials[0].maps[MATERIAL_MAP_DIFFUSE].color = BEIGE;

    const voxels = Array.from({ length: WORLD_SIZE }, () =>
        Array.from({ length: WORLD_SIZE }, () =>
            Array(WORLD_SIZE).fill(true)
        )
    );

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_FIRST_PERSON);

        if (IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
            const screenCenter = { x: GetScreenWidth() / 2, y: GetScreenHeight() / 2 };
            const ray = GetScreenToWorldRay(screenCenter, camera);

            let closestDistance = 99999.0;
            let closestVoxel = null;

            for (let x = 0; x < WORLD_SIZE; x++) {
                for (let y = 0; y < WORLD_SIZE; y++) {
                    for (let z = 0; z < WORLD_SIZE; z++) {
                        if (!voxels[x][y][z]) continue;

                        const box = {
                            min: { x: x - 0.5, y: y - 0.5, z: z - 0.5 },
                            max: { x: x + 0.5, y: y + 0.5, z: z + 0.5 }
                        };

                        const col = GetRayCollisionBox(ray, box);
                        if (col.hit && col.distance < closestDistance) {
                            closestDistance = col.distance;
                            closestVoxel = { x, y, z };
                        }
                    }
                }
            }

            if (closestVoxel) {
                voxels[closestVoxel.x][closestVoxel.y][closestVoxel.z] = false;
            }
        }

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                DrawGrid(10, 1.0);

                for (let x = 0; x < WORLD_SIZE; x++) {
                    for (let y = 0; y < WORLD_SIZE; y++) {
                        for (let z = 0; z < WORLD_SIZE; z++) {
                            if (!voxels[x][y][z]) continue;
                            const pos = { x, y, z };
                            DrawModel(cubeModel, pos, 1.0, BEIGE);
                            DrawCubeWires(pos, 1.0, 1.0, 1.0, BLACK);
                        }
                    }
                }
            EndMode3D();

            DrawCircle(GetScreenWidth() / 2, GetScreenHeight() / 2, 4, RED);
            DrawText("Click canvas to trap mouse (WASD to walk, ESC to release)", 10, 10, 16, DARKGRAY);
            DrawFPS(10, screenHeight - 30);
        EndDrawing();
    }

    UnloadModel(cubeModel);
    CloseWindow();
}`
    },

    //------------------------------------------------------------------------------
    // Core
    //------------------------------------------------------------------------------
    {
        id: 'core_picking3d',
        group: 'Core',
        title: '3D Picking',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [core] example - 3d picking");

    let camera = {
        position: { x: 10.0, y: 10.0, z: 10.0 },
        target: { x: 0.0, y: 0.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    const cubePosition = { x: 0.0, y: 1.0, z: 0.0 };
    const cubeSize = { x: 2.0, y: 2.0, z: 2.0 };

    let ray = { position: { x: 0, y: 0, z: 0 }, direction: { x: 0, y: 0, z: 0 } };
    let collision = { hit: false, distance: 0, point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 0, z: 0 } };

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        if (IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
            if (!collision.hit) {
                ray = GetScreenToWorldRay(GetMousePosition(), camera);
                const box = {
                    min: { x: cubePosition.x - cubeSize.x / 2, y: cubePosition.y - cubeSize.y / 2, z: cubePosition.z - cubeSize.z / 2 },
                    max: { x: cubePosition.x + cubeSize.x / 2, y: cubePosition.y + cubeSize.y / 2, z: cubePosition.z + cubeSize.z / 2 }
                };
                collision = GetRayCollisionBox(ray, box);
            } else {
                collision.hit = false;
            }
        }

        camera = UpdateCamera(camera, CAMERA_ORBITAL);

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                if (collision.hit) {
                    DrawCube(cubePosition, cubeSize.x, cubeSize.y, cubeSize.z, RED);
                    DrawCubeWires(cubePosition, cubeSize.x, cubeSize.y, cubeSize.z, MAROON);
                    DrawCubeWires(cubePosition, cubeSize.x + 0.2, cubeSize.y + 0.2, cubeSize.z + 0.2, GREEN);
                } else {
                    DrawCube(cubePosition, cubeSize.x, cubeSize.y, cubeSize.z, GRAY);
                    DrawCubeWires(cubePosition, cubeSize.x, cubeSize.y, cubeSize.z, DARKGRAY);
                }

                DrawRay(ray, MAROON);
                DrawGrid(10, 1.0);
            EndMode3D();

            DrawText("Click on the cube to ray-pick it", 10, 10, 20, DARKGRAY);
            if (collision.hit) {
                DrawText(TextFormat("Distance: %.2f", collision.distance), 10, 40, 20, DARKGRAY);
            }
            DrawFPS(10, screenHeight - 30);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'core_platformer2d',
        group: 'Core',
        title: '2D Platformer Camera',
        code: `function main() {
    const G = 400;
    const PLAYER_JUMP_SPD = 350.0;
    const PLAYER_HOR_SPD = 200.0;

    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [core] example - 2d camera platformer");

    let player = { position: { x: 400, y: 280 }, speed: 0, canJump: false };

    const envItems = [
        { rect: { x: -300, y: 400, width: 1000, height: 200 }, blocking: 1, color: LIGHTGRAY },
        { rect: { x: 400, y: 300, width: 200, height: 20 }, blocking: 1, color: GRAY },
        { rect: { x: 250, y: 220, width: 100, height: 15 }, blocking: 1, color: GRAY },
        { rect: { x: 650, y: 200, width: 100, height: 15 }, blocking: 1, color: GRAY },
        { rect: { x: -300, y: 350, width: 100, height: 20 }, blocking: 1, color: GRAY }
    ];

    let camera = {
        target: player.position,
        offset: { x: screenWidth / 2, y: screenHeight / 2 },
        rotation: 0.0,
        zoom: 1.0
    };

    // Three interchangeable camera-follow styles (press C to cycle). Each
    // gets the full player/env state and only touches camera.target.
    function updateCameraCenter(cam, plyr) {
        cam.offset = { x: screenWidth / 2, y: screenHeight / 2 };
        cam.target = plyr.position;
        return cam;
    }

    function updateCameraSmoothFollow(cam, plyr, delta) {
        const minSpeed = 30;
        const minEffectLength = 10;
        const fractionSpeed = 0.8;

        cam.offset = { x: screenWidth / 2, y: screenHeight / 2 };
        const diff = Vector2Subtract(plyr.position, cam.target);
        const length = Vector2Length(diff);

        if (length > minEffectLength) {
            const speed = Math.max(fractionSpeed * length, minSpeed);
            cam.target = Vector2Add(cam.target, Vector2Scale(diff, speed * delta / length));
        }
        return cam;
    }

    function updateCameraBoundsPush(cam, plyr) {
        const bbox = { x: 0.2, y: 0.2 };
        const bboxWorldMin = GetScreenToWorld2D({ x: (1 - bbox.x) * 0.5 * screenWidth, y: (1 - bbox.y) * 0.5 * screenHeight }, cam);
        const bboxWorldMax = GetScreenToWorld2D({ x: (1 + bbox.x) * 0.5 * screenWidth, y: (1 + bbox.y) * 0.5 * screenHeight }, cam);
        cam.offset = { x: (1 - bbox.x) * 0.5 * screenWidth, y: (1 - bbox.y) * 0.5 * screenHeight };

        if (plyr.position.x < bboxWorldMin.x) cam.target.x = plyr.position.x;
        if (plyr.position.y < bboxWorldMin.y) cam.target.y = plyr.position.y;
        if (plyr.position.x > bboxWorldMax.x) cam.target.x = bboxWorldMin.x + (plyr.position.x - bboxWorldMax.x);
        if (plyr.position.y > bboxWorldMax.y) cam.target.y = bboxWorldMin.y + (plyr.position.y - bboxWorldMax.y);
        return cam;
    }

    const cameraModeNames = ["CENTER", "SMOOTH FOLLOW", "BOUNDS PUSH"];
    let cameraMode = 0;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        const deltaTime = GetFrameTime();

        // Update player
        if (IsKeyDown(KEY_LEFT)) player.position.x -= PLAYER_HOR_SPD * deltaTime;
        if (IsKeyDown(KEY_RIGHT)) player.position.x += PLAYER_HOR_SPD * deltaTime;
        if (IsKeyDown(KEY_SPACE) && player.canJump) {
            player.speed = -PLAYER_JUMP_SPD;
            player.canJump = false;
        }

        let hitObstacle = false;
        for (let i = 0; i < envItems.length; i++) {
            const ei = envItems[i];
            const p = player.position;
            if (ei.blocking &&
                ei.rect.x <= p.x && ei.rect.x + ei.rect.width >= p.x &&
                ei.rect.y >= p.y && ei.rect.y < p.y + player.speed * deltaTime) {
                hitObstacle = true;
                player.speed = 0.0;
                player.position.y = ei.rect.y;
                break;
            }
        }

        if (!hitObstacle) {
            player.position.y += player.speed * deltaTime;
            player.speed += G * deltaTime;
            player.canJump = false;
        } else {
            player.canJump = true;
        }

        if (IsKeyPressed(KEY_C)) cameraMode = (cameraMode + 1) % 3;

        if (cameraMode === 0) camera = updateCameraCenter(camera, player);
        else if (cameraMode === 1) camera = updateCameraSmoothFollow(camera, player, deltaTime);
        else camera = updateCameraBoundsPush(camera, player);

        BeginDrawing();
            ClearBackground(LIGHTGRAY);

            BeginMode2D(camera);
                for (let i = 0; i < envItems.length; i++) {
                    DrawRectangleRec(envItems[i].rect, envItems[i].color);
                }
                DrawRectangleRec({ x: player.position.x - 20, y: player.position.y - 40, width: 40, height: 40 }, RED);
            EndMode2D();

            DrawText("Controls: LEFT/RIGHT move, SPACE jump, C switch camera style", 10, 10, 16, BLACK);
            DrawText(TextFormat("Camera style: %s", cameraModeNames[cameraMode]), 10, 30, 16, DARKGRAY);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'core_camera_zoom',
        group: 'Core',
        title: '2D Camera Mouse Zoom',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [core] example - 2d camera mouse zoom");

    let camera = { target: { x: 0, y: 0 }, offset: { x: screenWidth / 2, y: screenHeight / 2 }, rotation: 0.0, zoom: 1.0 };

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        // Pan by dragging with the right mouse button, in world space
        if (IsMouseButtonDown(MOUSE_BUTTON_RIGHT)) {
            let delta = GetMouseDelta();
            delta = Vector2Scale(delta, -1.0 / camera.zoom);
            camera.target = Vector2Add(camera.target, delta);
        }

        // Zoom around the point under the cursor, so it stays put
        const wheel = GetMouseWheelMove();
        if (wheel !== 0) {
            const mouseWorldPos = GetScreenToWorld2D(GetMousePosition(), camera);
            camera.offset = GetMousePosition();
            camera.target = mouseWorldPos;

            let scale = 0.2 * wheel;
            camera.zoom = Clamp(Math.exp(Math.log(camera.zoom) + scale), 0.125, 64.0);
        }

        BeginDrawing();
            ClearBackground(BLACK);

            BeginMode2D(camera);
                // Plain grid of world-space squares (no rlgl matrix stack
                // available in the sandbox, so drawn straight with rectangles
                // rather than the desktop example's rotated rlPushMatrix trick)
                for (let x = -500; x <= 500; x += 50) {
                    DrawRectangleLines(x, -500, 50, 1000, x === 0 ? RED : { r: 60, g: 60, b: 60, a: 255 });
                }
                for (let y = -500; y <= 500; y += 50) {
                    DrawRectangleLines(-500, y, 1000, 50, y === 0 ? GREEN : { r: 60, g: 60, b: 60, a: 255 });
                }
            EndMode2D();

            DrawText("Mouse wheel: zoom to cursor. Right-drag: pan.", 10, 10, 20, WHITE);
            DrawText(TextFormat("Zoom: %.3fx", camera.zoom), 10, 40, 20, LIME);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'core_splitscreen3d',
        group: 'Core',
        title: '3D Split Screen',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [core] example - 3d camera split screen");

    let cameraPlayer1 = {
        position: { x: 0.0, y: 1.0, z: -3.0 },
        target: { x: 0.0, y: 1.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };
    let cameraPlayer2 = {
        position: { x: -3.0, y: 3.0, z: 0.0 },
        target: { x: 0.0, y: 3.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    const screenSplit = LoadRenderTexture(screenWidth / 2, screenHeight);
    const splitSrc = { x: 0.0, y: 0.0, width: screenSplit.texture.width, height: -screenSplit.texture.height };

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        const deltaTime = GetFrameTime();

        // WASD/left-stick-style movement for player 1
        if (IsKeyDown(KEY_W)) { cameraPlayer1.position.z += 5.4 * deltaTime; cameraPlayer1.target.z += 5.4 * deltaTime; }
        if (IsKeyDown(KEY_S)) { cameraPlayer1.position.z -= 5.4 * deltaTime; cameraPlayer1.target.z -= 5.4 * deltaTime; }
        if (IsKeyDown(KEY_A)) { cameraPlayer1.position.x -= 5.4 * deltaTime; cameraPlayer1.target.x -= 5.4 * deltaTime; }
        if (IsKeyDown(KEY_D)) { cameraPlayer1.position.x += 5.4 * deltaTime; cameraPlayer1.target.x += 5.4 * deltaTime; }

        // Arrow keys for player 2
        if (IsKeyDown(KEY_UP)) { cameraPlayer2.position.x += 5.4 * deltaTime; cameraPlayer2.target.x += 5.4 * deltaTime; }
        if (IsKeyDown(KEY_DOWN)) { cameraPlayer2.position.x -= 5.4 * deltaTime; cameraPlayer2.target.x -= 5.4 * deltaTime; }
        if (IsKeyDown(KEY_LEFT)) { cameraPlayer2.position.z -= 5.4 * deltaTime; cameraPlayer2.target.z -= 5.4 * deltaTime; }
        if (IsKeyDown(KEY_RIGHT)) { cameraPlayer2.position.z += 5.4 * deltaTime; cameraPlayer2.target.z += 5.4 * deltaTime; }

        // Render player 2's view into an offscreen texture so we can draw
        // it side-by-side with player 1's view straight to the backbuffer
        BeginTextureMode(screenSplit);
            ClearBackground(SKYBLUE);
            BeginMode3D(cameraPlayer2);
                DrawPlane({ x: 0.0, y: 0.0, z: 0.0 }, { x: 25.0, y: 25.0 }, LIGHTGRAY);
                DrawCube({ x: -1.0, y: 0.5, z: 0.0 }, 1.0, 1.0, 1.0, BLUE);
                DrawCube({ x: 1.0, y: 0.5, z: 0.0 }, 1.0, 1.0, 1.0, LIME);
                DrawCube({ x: 0.0, y: 0.5, z: 1.0 }, 1.0, 1.0, 1.0, GOLD);
                DrawCubeWires(cameraPlayer1.position, 0.3, 0.3, 0.3, RED);
            EndMode3D();
            DrawRectangle(0, 0, GetScreenWidth() / 2, 30, Fade(RAYWHITE, 0.6));
            DrawText("PLAYER2: Arrow keys", 10, 5, 10, MAROON);
        EndTextureMode();

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(cameraPlayer1);
                DrawPlane({ x: 0.0, y: 0.0, z: 0.0 }, { x: 25.0, y: 25.0 }, LIGHTGRAY);
                DrawCube({ x: -1.0, y: 0.5, z: 0.0 }, 1.0, 1.0, 1.0, BLUE);
                DrawCube({ x: 1.0, y: 0.5, z: 0.0 }, 1.0, 1.0, 1.0, LIME);
                DrawCube({ x: 0.0, y: 0.5, z: 1.0 }, 1.0, 1.0, 1.0, GOLD);
                DrawCubeWires(cameraPlayer2.position, 0.3, 0.3, 0.3, GREEN);
            EndMode3D();
            DrawRectangle(0, 0, GetScreenWidth() / 2, 30, Fade(RAYWHITE, 0.6));
            DrawText("PLAYER1: WASD", 10, 5, 10, MAROON);

            DrawTextureRec(screenSplit.texture, splitSrc, { x: screenWidth / 2.0, y: 0 }, WHITE);
            DrawRectangle(screenWidth / 2 - 2, 0, 4, screenHeight, BLACK);
            DrawFPS(10, screenHeight - 30);
        EndDrawing();
    }

    UnloadRenderTexture(screenSplit);
    CloseWindow();
}`
    },

    //------------------------------------------------------------------------------
    // Shapes
    //------------------------------------------------------------------------------
    {
        id: 'shapes_starfield',
        group: 'Shapes',
        title: 'Starfield Effect',
        code: `function main() {
    const STAR_COUNT = 420;

    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shapes] example - starfield effect");

    const bgColor = ColorLerp(DARKBLUE, BLACK, 0.69);

    let speed = 10.0 / 9.0;
    let drawLines = true;

    const stars = [];
    const starsScreenPos = [];
    for (let i = 0; i < STAR_COUNT; i++) {
        stars.push({
            x: GetRandomValue(-screenWidth / 2, screenWidth / 2),
            y: GetRandomValue(-screenHeight / 2, screenHeight / 2),
            z: 1.0
        });
        starsScreenPos.push({ x: 0, y: 0 });
    }

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        const mouseMove = GetMouseWheelMove();
        if (Math.trunc(mouseMove) !== 0) speed += (2.0 * mouseMove) / 9.0;
        speed = Clamp(speed, 0.0, 2.0);
        if (speed === 0.0) speed = 0.1;

        if (IsKeyPressed(KEY_SPACE)) drawLines = !drawLines;

        const dt = GetFrameTime();
        for (let i = 0; i < STAR_COUNT; i++) {
            stars[i].z -= dt * speed;

            starsScreenPos[i] = {
                x: screenWidth * 0.5 + stars[i].x / stars[i].z,
                y: screenHeight * 0.5 + stars[i].y / stars[i].z
            };

            if (stars[i].z < 0.0 || starsScreenPos[i].x < 0 || starsScreenPos[i].y < 0.0 ||
                starsScreenPos[i].x > screenWidth || starsScreenPos[i].y > screenHeight) {
                stars[i].x = GetRandomValue(-screenWidth / 2, screenWidth / 2);
                stars[i].y = GetRandomValue(-screenHeight / 2, screenHeight / 2);
                stars[i].z = 1.0;
            }
        }

        BeginDrawing();
            ClearBackground(bgColor);

            for (let i = 0; i < STAR_COUNT; i++) {
                if (drawLines) {
                    const t = Clamp(stars[i].z + 1.0 / 32.0, 0.0, 1.0);
                    if (t - stars[i].z > 1e-3) {
                        const startPos = { x: screenWidth * 0.5 + stars[i].x / t, y: screenHeight * 0.5 + stars[i].y / t };
                        DrawLineV(startPos, starsScreenPos[i], RAYWHITE);
                    }
                } else {
                    const radius = Lerp(stars[i].z, 1.0, 5.0);
                    DrawCircleV(starsScreenPos[i], radius, RAYWHITE);
                }
            }

            DrawText(TextFormat("[MOUSE WHEEL] Current speed: %.0f", 9.0 * speed / 2.0), 10, 40, 20, RAYWHITE);
            DrawText(TextFormat("[SPACE] Draw mode: %s", drawLines ? "Lines" : "Circles"), 10, 70, 20, RAYWHITE);
            DrawFPS(10, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'shapes_bullethell',
        group: 'Shapes',
        title: 'Bullet Hell',
        code: `function main() {
    const MAX_BULLETS = 6000;

    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shapes] example - bullet hell");

    let bullets = [];
    let bulletRadius = 8;
    let bulletSpeed = 3.0;
    let bulletRows = 6;
    const bulletColor = [RED, SKYBLUE];

    let baseDirection = 0;
    let angleIncrement = 5;
    const spawnCooldown = 20;
    let spawnCooldownTimer = spawnCooldown;

    let magicCircleRotation = 0;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        if (bullets.length > MAX_BULLETS) bullets.splice(0, bullets.length - MAX_BULLETS);

        spawnCooldownTimer--;
        if (spawnCooldownTimer < 0) {
            spawnCooldownTimer = spawnCooldown;

            const degreesPerRow = 360.0 / bulletRows;
            for (let row = 0; row < bulletRows; row++) {
                const bulletDirection = baseDirection + degreesPerRow * row;
                bullets.push({
                    position: { x: screenWidth / 2, y: screenHeight / 2 },
                    acceleration: {
                        x: bulletSpeed * Math.cos(bulletDirection * DEG2RAD),
                        y: bulletSpeed * Math.sin(bulletDirection * DEG2RAD)
                    },
                    color: bulletColor[row % 2]
                });
            }

            baseDirection += angleIncrement;
        }

        bullets = bullets.filter((b) => {
            b.position.x += b.acceleration.x;
            b.position.y += b.acceleration.y;
            return b.position.x > -bulletRadius * 2 && b.position.x < screenWidth + bulletRadius * 2 &&
                   b.position.y > -bulletRadius * 2 && b.position.y < screenHeight + bulletRadius * 2;
        });

        if ((IsKeyPressed(KEY_RIGHT) || IsKeyPressed(KEY_D)) && bulletRows < 90) bulletRows++;
        if ((IsKeyPressed(KEY_LEFT) || IsKeyPressed(KEY_A)) && bulletRows > 1) bulletRows--;
        if (IsKeyPressed(KEY_UP) || IsKeyPressed(KEY_W)) bulletSpeed += 0.25;
        if ((IsKeyPressed(KEY_DOWN) || IsKeyPressed(KEY_S)) && bulletSpeed > 0.5) bulletSpeed -= 0.25;
        if (IsKeyDown(KEY_SPACE)) angleIncrement = (angleIncrement + 1) % 360;
        if (IsKeyPressed(KEY_C)) bullets = [];

        BeginDrawing();
            ClearBackground(RAYWHITE);

            magicCircleRotation++;
            DrawRectanglePro({ x: screenWidth / 2, y: screenHeight / 2, width: 120, height: 120 },
                { x: 60.0, y: 60.0 }, magicCircleRotation, PURPLE);
            DrawRectanglePro({ x: screenWidth / 2, y: screenHeight / 2, width: 120, height: 120 },
                { x: 60.0, y: 60.0 }, magicCircleRotation + 45, PURPLE);
            DrawCircleLines(screenWidth / 2, screenHeight / 2, 70, BLACK);
            DrawCircleLines(screenWidth / 2, screenHeight / 2, 50, BLACK);
            DrawCircleLines(screenWidth / 2, screenHeight / 2, 30, BLACK);

            for (let i = 0; i < bullets.length; i++) {
                DrawCircleV(bullets[i].position, bulletRadius, bullets[i].color);
            }

            DrawRectangle(10, 10, 300, 130, { r: 0, g: 0, b: 0, a: 200 });
            DrawText("Right/Left or A/D: rows count", 20, 20, 10, LIGHTGRAY);
            DrawText("Up/Down or W/S: bullet speed", 20, 40, 10, LIGHTGRAY);
            DrawText("Space (hold): spin the spawn angle", 20, 60, 10, LIGHTGRAY);
            DrawText("C: clear bullets", 20, 80, 10, LIGHTGRAY);
            DrawText(TextFormat("Bullets: %d  Rows: %d  Speed: %.2f", bullets.length, bulletRows, bulletSpeed), 20, 105, 10, LIGHTGRAY);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'shapes_pendulum',
        group: 'Shapes',
        title: 'Double Pendulum',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shapes] example - double pendulum");

    const origin = { x: screenWidth / 2, y: screenHeight / 2 - 60 };
    const g = 981.0;
    const len1 = 120.0, len2 = 120.0;
    const mass1 = 14.0, mass2 = 10.0;

    let a1 = Math.PI / 2, a2 = Math.PI / 2 + 0.3;
    let a1v = 0, a2v = 0;

    let trail = [];
    const MAX_TRAIL = 600;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        if (IsKeyPressed(KEY_R)) {
            a1 = Math.PI / 2; a2 = Math.PI / 2 + 0.3; a1v = 0; a2v = 0; trail = [];
        }

        // Sub-step the physics a few times per frame for a stable simulation
        for (let step = 0; step < 4; step++) {
            const dt = 1.0 / 240.0;
            const num1 = -g * (2 * mass1 + mass2) * Math.sin(a1);
            const num2 = -mass2 * g * Math.sin(a1 - 2 * a2);
            const num3 = -2 * Math.sin(a1 - a2) * mass2;
            const num4 = a2v * a2v * len2 + a1v * a1v * len1 * Math.cos(a1 - a2);
            const den = len1 * (2 * mass1 + mass2 - mass2 * Math.cos(2 * a1 - 2 * a2));
            const a1a = (num1 + num2 + num3 * num4) / den;

            const num5 = 2 * Math.sin(a1 - a2);
            const num6 = a1v * a1v * len1 * (mass1 + mass2);
            const num7 = g * (mass1 + mass2) * Math.cos(a1);
            const num8 = a2v * a2v * len2 * mass2 * Math.cos(a1 - a2);
            const den2 = len2 * (2 * mass1 + mass2 - mass2 * Math.cos(2 * a1 - 2 * a2));
            const a2a = (num5 * (num6 + num7 + num8)) / den2;

            a1v += a1a * dt;
            a2v += a2a * dt;
            a1 += a1v * dt;
            a2 += a2v * dt;
        }

        const x1 = origin.x + len1 * Math.sin(a1);
        const y1 = origin.y + len1 * Math.cos(a1);
        const x2 = x1 + len2 * Math.sin(a2);
        const y2 = y1 + len2 * Math.cos(a2);

        trail.push({ x: x2, y: y2 });
        if (trail.length > MAX_TRAIL) trail.shift();

        BeginDrawing();
            ClearBackground(BLACK);

            for (let i = 1; i < trail.length; i++) {
                const alpha = i / trail.length;
                DrawLineV(trail[i - 1], trail[i], Fade(SKYBLUE, alpha));
            }

            DrawLineEx(origin, { x: x1, y: y1 }, 3, RAYWHITE);
            DrawLineEx({ x: x1, y: y1 }, { x: x2, y: y2 }, 3, RAYWHITE);
            DrawCircleV(origin, 4, GRAY);
            DrawCircleV({ x: x1, y: y1 }, mass1, ORANGE);
            DrawCircleV({ x: x2, y: y2 }, mass2, GOLD);

            DrawText("Chaotic double pendulum - press R to reset", 10, 10, 20, RAYWHITE);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'shapes_kaleidoscope',
        group: 'Shapes',
        title: 'Kaleidoscope',
        code: `function main() {
    const MAX_DRAW_LINES = 8192;

    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shapes] example - kaleidoscope");

    let symmetry = 6;
    let angle = 360.0 / symmetry;
    const thickness = 3.0;
    const offset = { x: screenWidth / 2.0, y: screenHeight / 2.0 };
    const scaleVector = { x: 1.0, y: -1.0 };

    let camera = { target: { x: 0, y: 0 }, offset: offset, rotation: 0.0, zoom: 1.0 };

    let lines = [];
    let mousePos = { x: 0, y: 0 };
    let prevMousePos = { x: 0, y: 0 };

    function initMandala() {
        lines = [];
        const numRings = 14;
        const ptsPerRing = 12;
        for (let r = 1; r <= numRings; r++) {
            const rad = r * 14.0;
            const hue = (r * 25) % 360;
            const col = ColorFromHSV(hue, 0.85, 1.0);
            for (let i = 0; i < ptsPerRing; i++) {
                const a1 = (i * (360.0 / ptsPerRing) + r * 6) * DEG2RAD;
                const a2 = ((i + 1) * (360.0 / ptsPerRing) + r * 6) * DEG2RAD;
                const p1 = { x: Math.cos(a1) * rad, y: Math.sin(a1) * rad };
                const p2 = { x: Math.cos(a2) * rad, y: Math.sin(a2) * rad };
                lines.push({ start: p1, end: p2, color: col });
                lines.push({ start: { x: p1.x, y: -p1.y }, end: { x: p2.x, y: -p2.y }, color: col });
            }
        }
    }
    initMandala();

    SetTargetFPS(30);

    while (!WindowShouldClose()) {
        prevMousePos = mousePos;
        mousePos = GetMousePosition();

        if (IsKeyPressed(KEY_UP) && symmetry < 24) { symmetry++; angle = 360.0 / symmetry; }
        if (IsKeyPressed(KEY_DOWN) && symmetry > 2) { symmetry--; angle = 360.0 / symmetry; }
        if (IsKeyPressed(KEY_R)) initMandala();

        let lineStart = Vector2Subtract(mousePos, offset);
        let lineEnd = Vector2Subtract(prevMousePos, offset);

        if (IsMouseButtonDown(MOUSE_BUTTON_LEFT) && lines.length < MAX_DRAW_LINES - symmetry * 2) {
            const hueBase = (GetTime() * 40) % 360;
            for (let s = 0; s < symmetry; s++) {
                lineStart = Vector2Rotate(lineStart, angle * DEG2RAD);
                lineEnd = Vector2Rotate(lineEnd, angle * DEG2RAD);
                const col = ColorFromHSV(hueBase, 0.8, 1.0);

                lines.push({ start: lineStart, end: lineEnd, color: col });
                lines.push({ start: Vector2Multiply(lineStart, scaleVector), end: Vector2Multiply(lineEnd, scaleVector), color: col });
            }
        }

        BeginDrawing();
            ClearBackground(BLACK);

            BeginMode2D(camera);
                for (let i = 0; i < lines.length; i++) {
                    DrawLineEx(lines[i].start, lines[i].end, thickness, lines[i].color);
                }
            EndMode2D();

            DrawText("Drag mouse to draw. UP/DOWN: symmetry. R: reset mandala", 10, 10, 18, RAYWHITE);
            DrawText(TextFormat("Symmetry: %d", symmetry), 10, 34, 18, LIME);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },

    //------------------------------------------------------------------------------
    // Textures
    //------------------------------------------------------------------------------
    {
        id: 'textures_bunnymark',
        group: 'Textures',
        title: 'Bunnymark',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [textures] example - bunnymark");

    const texBunny = LoadTexture("resources/raybunny.png");

    let bunnies = [];
    const MAX_BUNNIES = 30000;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        if (IsMouseButtonDown(MOUSE_BUTTON_LEFT)) {
            for (let i = 0; i < 80 && bunnies.length < MAX_BUNNIES; i++) {
                bunnies.push({
                    position: GetMousePosition(),
                    speed: { x: GetRandomValue(-250, 250) / 60.0, y: GetRandomValue(-250, 250) / 60.0 },
                    color: { r: GetRandomValue(50, 240), g: GetRandomValue(80, 240), b: GetRandomValue(100, 240), a: 255 }
                });
            }
        }
        if (IsKeyPressed(KEY_C)) bunnies = [];

        for (let i = 0; i < bunnies.length; i++) {
            const b = bunnies[i];
            b.position.x += b.speed.x;
            b.position.y += b.speed.y;

            if (b.position.x + texBunny.width / 2 > screenWidth || b.position.x + texBunny.width / 2 < 0) b.speed.x *= -1;
            if (b.position.y + texBunny.height / 2 > screenHeight || b.position.y + texBunny.height / 2 - 40 < 0) b.speed.y *= -1;
        }

        BeginDrawing();
            ClearBackground(RAYWHITE);

            for (let i = 0; i < bunnies.length; i++) {
                DrawTexture(texBunny, Math.trunc(bunnies[i].position.x), Math.trunc(bunnies[i].position.y), bunnies[i].color);
            }

            DrawRectangle(0, 0, screenWidth, 40, BLACK);
            DrawText(TextFormat("bunnies: %d", bunnies.length), 120, 10, 20, GREEN);
            DrawText(TextFormat("batched draw calls: %d", 1 + Math.trunc(bunnies.length / 8192)), 320, 10, 20, MAROON);
            DrawText("Hold LEFT CLICK to spawn bunnies, C to clear", 560, 15, 10, DARKGRAY);
            DrawFPS(10, 10);
        EndDrawing();
    }

    UnloadTexture(texBunny);
    CloseWindow();
}`
    },
    {
        id: 'textures_cellular',
        group: 'Textures',
        title: 'Cellular Automata',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [textures] example - cellular automata");

    const imageWidth = 800;
    const imageHeight = 450;

    // Famous elementary-CA rules (Wolfram numbering) to cycle through
    const rules = [30, 90, 110, 184, 60, 150, 45, 22];
    let ruleIndex = 0;

    let image = null;
    let texture = null;
    let currentLine = 1;

    function seedImage() {
        if (texture) UnloadTexture(texture);
        if (image) UnloadImage(image);
        image = GenImageColor(imageWidth, imageHeight, RAYWHITE);
        ImageDrawPixel(image, Math.trunc(imageWidth / 2), 0, BLACK);
        texture = LoadTextureFromImage(image);
        currentLine = 1;
    }
    seedImage();

    function computeLine(line, rule) {
        for (let i = 1; i < imageWidth - 1; i++) {
            const prevValue =
                (GetImageColor(image, i - 1, line - 1).r < 5 ? 4 : 0) +
                (GetImageColor(image, i, line - 1).r < 5 ? 2 : 0) +
                (GetImageColor(image, i + 1, line - 1).r < 5 ? 1 : 0);
            const currValue = (rule & (1 << prevValue)) !== 0;
            ImageDrawPixel(image, i, line, currValue ? BLACK : RAYWHITE);
        }
    }

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        for (let n = 0; n < 8; n++) {
            if (currentLine >= imageHeight) break;
            computeLine(currentLine, rules[ruleIndex]);
            currentLine++;
        }
        UpdateTexture(texture, image);

        for (let k = 0; k < 8; k++) {
            if (IsKeyPressed(KEY_ONE + k)) { ruleIndex = k; seedImage(); }
        }
        if (IsKeyPressed(KEY_R)) seedImage();

        BeginDrawing();
            ClearBackground(RAYWHITE);
            DrawTexture(texture, 0, 0, WHITE);

            DrawRectangle(0, 0, screenWidth, 30, Fade(BLACK, 0.6));
            DrawText(TextFormat("Rule %d  -  keys 1-8 pick a rule, R reseeds", rules[ruleIndex]), 10, 7, 18, RAYWHITE);
            DrawFPS(screenWidth - 90, 40);
        EndDrawing();
    }

    UnloadTexture(texture);
    UnloadImage(image);
    CloseWindow();
}`
    },
    {
        id: 'textures_paint',
        group: 'Textures',
        title: 'Mouse Painting',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [textures] example - mouse painting");

    const colors = [
        RAYWHITE, YELLOW, GOLD, ORANGE, PINK, RED, MAROON, GREEN, LIME, DARKGREEN,
        SKYBLUE, BLUE, DARKBLUE, PURPLE, VIOLET, DARKPURPLE, BEIGE, BROWN, DARKBROWN,
        LIGHTGRAY, GRAY, DARKGRAY, BLACK
    ];

    const colorsRecs = [];
    for (let i = 0; i < colors.length; i++) {
        colorsRecs.push({ x: 10 + 32.0 * i, y: 10, width: 30, height: 30 });
    }

    let colorSelected = 0;
    let brushSize = 20.0;

    const target = LoadRenderTexture(screenWidth, screenHeight);
    BeginTextureMode(target);
        ClearBackground(colors[0]);
    EndTextureMode();

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        const mousePos = GetMousePosition();

        if (IsKeyPressed(KEY_RIGHT)) colorSelected = Math.min(colorSelected + 1, colors.length - 1);
        if (IsKeyPressed(KEY_LEFT)) colorSelected = Math.max(colorSelected - 1, 0);

        for (let i = 0; i < colors.length; i++) {
            if (CheckCollisionPointRec(mousePos, colorsRecs[i]) && IsMouseButtonPressed(MOUSE_BUTTON_LEFT)) {
                colorSelected = i;
            }
        }

        brushSize = Clamp(brushSize + GetMouseWheelMove() * 5, 2, 60);

        if (IsKeyPressed(KEY_C)) {
            BeginTextureMode(target);
                ClearBackground(colors[0]);
            EndTextureMode();
        }

        if (mousePos.y > 50 && IsMouseButtonDown(MOUSE_BUTTON_LEFT)) {
            BeginTextureMode(target);
                DrawCircle(Math.trunc(mousePos.x), Math.trunc(mousePos.y), brushSize, colors[colorSelected]);
            EndTextureMode();
        }
        if (mousePos.y > 50 && IsMouseButtonDown(MOUSE_BUTTON_RIGHT)) {
            BeginTextureMode(target);
                DrawCircle(Math.trunc(mousePos.x), Math.trunc(mousePos.y), brushSize, colors[0]);
            EndTextureMode();
        }

        BeginDrawing();
            ClearBackground(RAYWHITE);

            DrawTextureRec(target.texture, { x: 0, y: 0, width: target.texture.width, height: -target.texture.height }, { x: 0, y: 0 }, WHITE);

            DrawRectangle(0, 0, screenWidth, 50, Fade(RAYWHITE, 0.85));
            for (let i = 0; i < colors.length; i++) {
                DrawRectangleRec(colorsRecs[i], colors[i]);
            }
            DrawRectangleLinesEx(colorsRecs[colorSelected], 3, BLACK);
            DrawText("LEFT/RIGHT arrows or click swatches. C clears. Wheel = brush size", 10, 33, 12, DARKGRAY);
            DrawFPS(screenWidth - 90, 15);
        EndDrawing();
    }

    UnloadRenderTexture(target);
    CloseWindow();
}`
    },
    {
        id: 'textures_particles',
        group: 'Textures',
        title: 'Particles Blending',
        code: `function main() {
    const MAX_PARTICLES = 200;

    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [textures] example - particles blending");

    const mouseTail = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
        mouseTail.push({
            position: { x: 0, y: 0 },
            color: { r: GetRandomValue(0, 255), g: GetRandomValue(0, 255), b: GetRandomValue(0, 255), a: 255 },
            alpha: 1.0,
            size: GetRandomValue(1, 30) / 20.0,
            rotation: GetRandomValue(0, 360),
            active: false
        });
    }

    const gravity = 3.0;
    const smoke = LoadTexture("resources/spark_flame.png");
    let blending = BLEND_ALPHA;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        for (let i = 0; i < MAX_PARTICLES; i++) {
            if (!mouseTail[i].active) {
                mouseTail[i].active = true;
                mouseTail[i].alpha = 1.0;
                mouseTail[i].position = GetMousePosition();
                break;
            }
        }

        for (let i = 0; i < MAX_PARTICLES; i++) {
            if (mouseTail[i].active) {
                mouseTail[i].position.y += gravity / 2;
                mouseTail[i].alpha -= 0.005;
                if (mouseTail[i].alpha <= 0.0) mouseTail[i].active = false;
                mouseTail[i].rotation += 2.0;
            }
        }

        if (IsKeyPressed(KEY_SPACE)) blending = (blending === BLEND_ALPHA) ? BLEND_ADDITIVE : BLEND_ALPHA;

        BeginDrawing();
            ClearBackground(DARKGRAY);

            BeginBlendMode(blending);
                for (let i = 0; i < MAX_PARTICLES; i++) {
                    if (mouseTail[i].active) {
                        DrawTexturePro(smoke, { x: 0, y: 0, width: smoke.width, height: smoke.height },
                            { x: mouseTail[i].position.x, y: mouseTail[i].position.y, width: smoke.width * mouseTail[i].size, height: smoke.height * mouseTail[i].size },
                            { x: smoke.width * mouseTail[i].size / 2.0, y: smoke.height * mouseTail[i].size / 2.0 },
                            mouseTail[i].rotation, Fade(mouseTail[i].color, mouseTail[i].alpha));
                    }
                }
            EndBlendMode();

            DrawText("PRESS SPACE to change blending mode", 180, 20, 20, BLACK);
            if (blending === BLEND_ALPHA) DrawText("ALPHA BLENDING", 290, screenHeight - 40, 20, BLACK);
            else DrawText("ADDITIVE BLENDING", 280, screenHeight - 40, 20, RAYWHITE);
        EndDrawing();
    }

    UnloadTexture(smoke);
    CloseWindow();
}`
    },

    //------------------------------------------------------------------------------
    // Models
    //------------------------------------------------------------------------------
    {
        id: 'models_solarsystem',
        group: 'Models',
        title: 'Solar System',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [models] example - solar system");

    let camera = {
        position: { x: 0.0, y: 18.0, z: 22.0 },
        target: { x: 0.0, y: 0.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    // name, orbit radius, orbit period (s), spin period (s), size, color
    const planets = [
        { name: "Mercury", orbit: 3.0, period: 3.0, spin: 6.0, size: 0.22, color: { r: 180, g: 170, b: 160, a: 255 } },
        { name: "Venus", orbit: 4.2, period: 5.0, spin: 14.0, size: 0.35, color: { r: 230, g: 200, b: 140, a: 255 } },
        { name: "Earth", orbit: 5.6, period: 8.0, spin: 1.0, size: 0.37, color: SKYBLUE },
        { name: "Mars", orbit: 6.8, period: 12.0, spin: 1.03, size: 0.28, color: { r: 210, g: 110, b: 80, a: 255 } },
        { name: "Jupiter", orbit: 9.5, period: 28.0, spin: 0.4, size: 0.9, color: { r: 210, g: 180, b: 140, a: 255 } },
        { name: "Saturn", orbit: 12.0, period: 40.0, spin: 0.45, size: 0.75, color: GOLD }
    ];

    let timeScale = 1.0;
    let paused = false;
    let elapsed = 0.0;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_ORBITAL);

        if (IsKeyPressed(KEY_SPACE)) paused = !paused;
        if (IsKeyDown(KEY_UP)) timeScale = Math.min(timeScale + 0.05, 8.0);
        if (IsKeyDown(KEY_DOWN)) timeScale = Math.max(timeScale - 0.05, 0.1);
        if (!paused) elapsed += GetFrameTime() * timeScale;

        BeginDrawing();
            ClearBackground(BLACK);

            BeginMode3D(camera);
                DrawSphere({ x: 0, y: 0, z: 0 }, 1.1, GOLD);
                DrawSphereWires({ x: 0, y: 0, z: 0 }, 1.25, 8, 8, Fade(GOLD, 0.4));

                for (let i = 0; i < planets.length; i++) {
                    const p = planets[i];
                    const angle = (elapsed / p.period) * 2 * Math.PI;
                    const pos = { x: Math.cos(angle) * p.orbit, y: 0, z: Math.sin(angle) * p.orbit };

                    // Faint orbit ring
                    DrawCircle3D({ x: 0, y: 0, z: 0 }, p.orbit, { x: 1, y: 0, z: 0 }, 90, Fade(GRAY, 0.3));

                    DrawSphere(pos, p.size, p.color);
                }
            EndMode3D();

            DrawText("A tiny solar system - drag to orbit, wheel to zoom", 10, 10, 18, RAYWHITE);
            DrawText("SPACE pause, UP/DOWN change speed", 10, 32, 18, RAYWHITE);
            DrawText(TextFormat("Speed: %.2fx  %s", timeScale, paused ? "(paused)" : ""), 10, 54, 18, LIME);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'models_tesseract',
        group: 'Models',
        title: 'Tesseract View',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [models] example - tesseract view");

    let camera = {
        position: { x: 4.0, y: 4.0, z: 4.0 },
        target: { x: 0.0, y: 0.0, z: 0.0 },
        up: { x: 0.0, y: 0.0, z: 1.0 },
        fovy: 50.0,
        projection: CAMERA_PERSPECTIVE
    };

    // The 16 vertices of a 4D hypercube: every combination of +-1 in XYZW
    const tesseract = [];
    for (let x = -1; x <= 1; x += 2)
        for (let y = -1; y <= 1; y += 2)
            for (let z = -1; z <= 1; z += 2)
                for (let w = -1; w <= 1; w += 2)
                    tesseract.push({ x, y, z, w });

    let paused = false;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_ORBITAL);
        if (IsKeyPressed(KEY_SPACE)) paused = !paused;

        const rotation = paused ? 0.0 : DEG2RAD * 45.0 * GetTime();

        const transformed = [];
        const wValues = [];
        for (let i = 0; i < tesseract.length; i++) {
            const p = { ...tesseract[i] };

            // Rotate the XW plane - this is the 4D part that makes it "tumble"
            const rotXW = Vector2Rotate({ x: p.x, y: p.w }, rotation);
            p.x = rotXW.x;
            p.w = rotXW.y;

            // Perspective-project from 4D down to 3D from viewpoint (0,0,0,3)
            const c = 3.0 / (3.0 - p.w);
            transformed.push({ x: c * p.x, y: c * p.y, z: c * p.z });
            wValues.push(p.w);
        }

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                for (let i = 0; i < 16; i++) {
                    DrawSphere(transformed[i], Math.abs(wValues[i] * 0.1) + 0.02, RED);

                    for (let j = i + 1; j < 16; j++) {
                        const v1 = tesseract[i], v2 = tesseract[j];
                        const diff = (v1.x === v2.x ? 1 : 0) + (v1.y === v2.y ? 1 : 0) + (v1.z === v2.z ? 1 : 0) + (v1.w === v2.w ? 1 : 0);
                        // Two vertices are connected by an edge if they differ in exactly one coordinate
                        if (diff === 3) DrawLine3D(transformed[i], transformed[j], MAROON);
                    }
                }
            EndMode3D();

            DrawText("A rotating 4D hypercube, projected down to 3D", 10, 10, 18, DARKGRAY);
            DrawText("SPACE to pause the 4D rotation", 10, 32, 18, DARKGRAY);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'models_wavingcubes',
        group: 'Models',
        title: 'Waving Cubes',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [models] example - waving cubes");

    let camera = {
        position: { x: 30.0, y: 20.0, z: 30.0 },
        target: { x: 0.0, y: 0.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 70.0,
        projection: CAMERA_PERSPECTIVE
    };

    const numBlocks = 12;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        const time = GetTime();
        const scale = (2.0 + Math.sin(time)) * 0.7;

        const cameraTime = time * 0.3;
        camera.position.x = Math.cos(cameraTime) * 40.0;
        camera.position.z = Math.sin(cameraTime) * 40.0;

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                DrawGrid(10, 5.0);

                for (let x = 0; x < numBlocks; x++) {
                    for (let y = 0; y < numBlocks; y++) {
                        for (let z = 0; z < numBlocks; z++) {
                            const blockScale = (x + y + z) / 24.0;
                            const scatter = Math.sin(blockScale * 20.0 + time * 4.0);

                            const cubePos = {
                                x: (x - numBlocks / 2) * (scale * 3.0) + scatter,
                                y: (y - numBlocks / 2) * (scale * 2.0) + scatter,
                                z: (z - numBlocks / 2) * (scale * 3.0) + scatter
                            };

                            const cubeColor = ColorFromHSV(((x + y + z) * 18) % 360, 0.75, 0.9);
                            const cubeSize = (2.4 - scale) * blockScale;

                            DrawCube(cubePos, cubeSize, cubeSize, cubeSize, cubeColor);
                        }
                    }
                }
            EndMode3D();

            DrawText("A wall of cubes rippling through 3D space", 10, 10, 18, DARKGRAY);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    CloseWindow();
}`
    },
    {
        id: 'models_billboards',
        group: 'Models',
        title: 'Billboard Rendering',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [models] example - billboard rendering");

    let camera = {
        position: { x: 5.0, y: 4.0, z: 5.0 },
        target: { x: 0.0, y: 2.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    const bill = LoadTexture("resources/billboard.png");
    const billPositionStatic = { x: 0.0, y: 2.0, z: 0.0 };
    const billPositionRotating = { x: 2.5, y: 2.0, z: 1.5 };

    const source = { x: 0.0, y: 0.0, width: bill.width, height: bill.height };
    const size = { x: (source.width / source.height) * 2.0, y: 2.0 };
    const origin = Vector2Scale(size, 0.5);

    let rotation = 0.0;

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_ORBITAL);
        rotation += 0.4;

        const distanceStatic = Vector3Distance(camera.position, billPositionStatic);
        const distanceRotating = Vector3Distance(camera.position, billPositionRotating);

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                DrawGrid(10, 1.0);

                // Farther billboard first - correct draw order for transparency
                if (distanceStatic > distanceRotating) {
                    DrawBillboard(camera, bill, billPositionStatic, 2.0, WHITE);
                    DrawBillboardPro(camera, bill, source, billPositionRotating, { x: 0, y: 1, z: 0 }, size, origin, rotation, WHITE);
                } else {
                    DrawBillboardPro(camera, bill, source, billPositionRotating, { x: 0, y: 1, z: 0 }, size, origin, rotation, WHITE);
                    DrawBillboard(camera, bill, billPositionStatic, 2.0, WHITE);
                }
            EndMode3D();

            DrawText("Billboards always face the camera, even the rotating one", 10, 10, 18, DARKGRAY);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    UnloadTexture(bill);
    CloseWindow();
}`
    },

    //------------------------------------------------------------------------------
    // Shaders
    //------------------------------------------------------------------------------
    {
        id: 'shaders_julia',
        group: 'Shaders',
        title: 'Julia Set',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shaders] example - julia set");

    // A few good julia set constants to jump between (keys 1-6)
    const pointsOfInterest = [
        [-0.348827, 0.607167], [-0.786268, 0.169728], [-0.8, 0.156],
        [0.285, 0.0], [-0.835, -0.2321], [-0.70176, -0.3842]
    ];

    const zoomSpeed = 1.01;
    const offsetSpeedMul = 2.0;
    const startingZoom = 0.75;

    // NULL vertex shader falls back to raylib's default (screen-space quad)
    const shader = LoadShader("", "resources/shaders/glsl100/julia_set.fs");
    const target = LoadRenderTexture(screenWidth, screenHeight);

    let c = [pointsOfInterest[0][0], pointsOfInterest[0][1]];
    let offset = [0.0, 0.0];
    let zoom = startingZoom;

    const cLoc = GetShaderLocation(shader, "c");
    const zoomLoc = GetShaderLocation(shader, "zoom");
    const offsetLoc = GetShaderLocation(shader, "offset");

    SetShaderValueVec2(shader, cLoc, { x: c[0], y: c[1] });
    SetShaderValueFloat(shader, zoomLoc, zoom);
    SetShaderValueVec2(shader, offsetLoc, { x: offset[0], y: offset[1] });

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        for (let k = 0; k < 6; k++) {
            if (IsKeyPressed(KEY_ONE + k)) {
                c = [pointsOfInterest[k][0], pointsOfInterest[k][1]];
                SetShaderValueVec2(shader, cLoc, { x: c[0], y: c[1] });
            }
        }

        if (IsKeyPressed(KEY_R)) {
            zoom = startingZoom;
            offset = [0.0, 0.0];
            SetShaderValueFloat(shader, zoomLoc, zoom);
            SetShaderValueVec2(shader, offsetLoc, { x: offset[0], y: offset[1] });
        }

        if (IsMouseButtonDown(MOUSE_BUTTON_LEFT) || IsMouseButtonDown(MOUSE_BUTTON_RIGHT)) {
            zoom *= IsMouseButtonDown(MOUSE_BUTTON_LEFT) ? zoomSpeed : 1.0 / zoomSpeed;

            const mousePos = GetMousePosition();
            const offsetVelocity = {
                x: (mousePos.x / screenWidth - 0.5) * offsetSpeedMul / zoom,
                y: (mousePos.y / screenHeight - 0.5) * offsetSpeedMul / zoom
            };
            offset[0] += GetFrameTime() * offsetVelocity.x;
            offset[1] += GetFrameTime() * offsetVelocity.y;

            SetShaderValueFloat(shader, zoomLoc, zoom);
            SetShaderValueVec2(shader, offsetLoc, { x: offset[0], y: offset[1] });
        }

        BeginDrawing();
            ClearBackground(BLACK);

            BeginShaderMode(shader);
                DrawTextureRec(target.texture, { x: 0, y: 0, width: screenWidth, height: -screenHeight }, { x: 0, y: 0 }, WHITE);
            EndShaderMode();

            DrawText("Left/right click: zoom in/out. Keys 1-6: jump to a preset. R: reset.", 10, 10, 16, RAYWHITE);
            DrawText(TextFormat("Zoom: %.4f", zoom), 10, 30, 16, LIME);
            DrawFPS(screenWidth - 90, 10);
        EndDrawing();
    }

    UnloadRenderTexture(target);
    UnloadShader(shader);
    CloseWindow();
}`
    },
    {
        id: 'shaders_gameoflife',
        group: 'Shaders',
        title: 'Game of Life (GPU)',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shaders] example - game of life");

    const worldSize = 400; // square GPU world, smaller than raylib's desktop
                            // example (2048) so it stays comfortable on WebGL

    const shader = LoadShader("", "resources/shaders/glsl100/game_of_life.fs");
    const resolutionLoc = GetShaderLocation(shader, "resolution");
    SetShaderValueVec2(shader, resolutionLoc, { x: worldSize, y: worldSize });

    let worldA = LoadRenderTexture(worldSize, worldSize);
    let worldB = LoadRenderTexture(worldSize, worldSize);

    function randomize(target) {
        const seed = GenImageColor(worldSize, worldSize, RAYWHITE);
        for (let x = 0; x < worldSize; x++) {
            for (let y = 0; y < worldSize; y++) {
                if (GetRandomValue(0, 100) < 18) ImageDrawPixel(seed, x, y, BLACK);
            }
        }
        const seedTex = LoadTextureFromImage(seed);
        BeginTextureMode(target);
            DrawTexture(seedTex, 0, 0, WHITE);
        EndTextureMode();
        UnloadTexture(seedTex);
        UnloadImage(seed);
    }
    randomize(worldA);

    const worldRectSource = { x: 0, y: 0, width: worldSize, height: -worldSize };
    const worldRectDest = { x: 0, y: 0, width: worldSize, height: worldSize };
    const screenDest = { x: 0, y: 0, width: screenWidth, height: screenHeight };

    let paused = false;

    SetTargetFPS(30);

    while (!WindowShouldClose()) {
        if (IsKeyPressed(KEY_SPACE)) paused = !paused;
        if (IsKeyPressed(KEY_R)) randomize(worldA);

        if (IsMouseButtonDown(MOUSE_BUTTON_LEFT)) {
            const mp = GetMousePosition();
            if (mp.x >= 0 && mp.x < screenWidth && mp.y >= 0 && mp.y < screenHeight) {
                const wx = (mp.x / screenWidth) * worldSize;
                const wy = (mp.y / screenHeight) * worldSize;
                BeginTextureMode(worldA);
                    DrawCircle(Math.trunc(wx), Math.trunc(wy), 4, BLACK);
                EndTextureMode();
            }
        }

        if (!paused) {
            BeginTextureMode(worldB);
                BeginShaderMode(shader);
                    DrawTexturePro(worldA.texture, worldRectSource, worldRectDest, { x: 0, y: 0 }, 0.0, RAYWHITE);
                EndShaderMode();
            EndTextureMode();

            const tmp = worldA;
            worldA = worldB;
            worldB = tmp;
        }

        BeginDrawing();
            ClearBackground(RAYWHITE);

            DrawTexturePro(worldA.texture, worldRectSource, screenDest, { x: 0, y: 0 }, 0.0, WHITE);

            DrawRectangle(0, 0, screenWidth, 30, Fade(RAYWHITE, 0.85));
            DrawText("Conway's Game of Life, running on the GPU. Click to draw cells.", 10, 7, 16, DARKBLUE);
            DrawText("SPACE pause, R randomize", 10, screenHeight - 22, 16, DARKGRAY);
            DrawFPS(screenWidth - 90, 40);
        EndDrawing();
    }

    UnloadShader(shader);
    UnloadRenderTexture(worldA);
    UnloadRenderTexture(worldB);
    CloseWindow();
}`
    },
    {
        id: 'shaders_postfx',
        group: 'Shaders',
        title: 'Postprocessing',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shaders] example - postprocessing");

    let camera = {
        position: { x: 10.0, y: 10.0, z: 10.0 },
        target: { x: 0.0, y: 0.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    const effects = [
        { name: "GRAYSCALE", shader: LoadShader("", "resources/shaders/glsl100/grayscale.fs") },
        { name: "PIXELIZER", shader: LoadShader("", "resources/shaders/glsl100/pixelizer.fs") },
        { name: "BLUR", shader: LoadShader("", "resources/shaders/glsl100/blur.fs") },
        { name: "CROSS HATCHING", shader: LoadShader("", "resources/shaders/glsl100/cross_hatching.fs") }
    ];
    let effectIndex = 0;

    const target = LoadRenderTexture(screenWidth, screenHeight);
    const targetSource = { x: 0, y: 0, width: target.texture.width, height: -target.texture.height };

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_ORBITAL);

        for (let k = 0; k < effects.length; k++) {
            if (IsKeyPressed(KEY_ONE + k)) effectIndex = k;
        }
        if (IsKeyPressed(KEY_RIGHT)) effectIndex = (effectIndex + 1) % effects.length;
        if (IsKeyPressed(KEY_LEFT)) effectIndex = (effectIndex + effects.length - 1) % effects.length;

        // Render the 3D scene to an offscreen texture first, then draw that
        // texture back to the screen through the selected post-process shader
        BeginTextureMode(target);
            ClearBackground(RAYWHITE);
            BeginMode3D(camera);
                DrawGrid(10, 1.0);
                for (let x = -2; x <= 2; x++) {
                    for (let z = -2; z <= 2; z++) {
                        const h = 1.0 + Math.sin(GetTime() + x * 0.7 + z * 0.7) * 0.5;
                        DrawCube({ x: x * 2.2, y: h / 2, z: z * 2.2 }, 1.0, h, 1.0, ColorFromHSV(((x + z) * 40 + 200) % 360, 0.6, 0.9));
                    }
                }
            EndMode3D();
        EndTextureMode();

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginShaderMode(effects[effectIndex].shader);
                DrawTextureRec(target.texture, targetSource, { x: 0, y: 0 }, WHITE);
            EndShaderMode();

            DrawRectangle(0, 0, screenWidth, 30, Fade(BLACK, 0.6));
            DrawText(TextFormat("Effect: %s  (keys 1-%d, or LEFT/RIGHT)", effects[effectIndex].name, effects.length), 10, 7, 16, RAYWHITE);
            DrawFPS(screenWidth - 90, 40);
        EndDrawing();
    }

    for (let i = 0; i < effects.length; i++) UnloadShader(effects[i].shader);
    UnloadRenderTexture(target);
    CloseWindow();
}`
    },
    {
        id: 'shaders_celshading',
        group: 'Shaders',
        title: 'Cel Shading',
        code: `function main() {
    const screenWidth = 800;
    const screenHeight = 450;
    InitWindow(screenWidth, screenHeight, "raylib [shaders] example - cel shading");

    let camera = {
        position: { x: 9.0, y: 6.0, z: 9.0 },
        target: { x: 0.0, y: 1.0, z: 0.0 },
        up: { x: 0.0, y: 1.0, z: 0.0 },
        fovy: 45.0,
        projection: CAMERA_PERSPECTIVE
    };

    const model = LoadModel("resources/models/iqm/guy.iqm");
    const texture = LoadTexture("resources/models/iqm/guytex.png");
    model.materials[0].maps[MATERIAL_MAP_DIFFUSE].texture = texture;

    const anims = LoadModelAnimations("resources/models/iqm/guyanim.iqm");
    let animCurrentFrame = 0.0;

    const celShader = LoadShader("resources/shaders/glsl100/cel.vs", "resources/shaders/glsl100/cel.fs");
    celShader.locs[SHADER_LOC_VECTOR_VIEW] = GetShaderLocation(celShader, "viewPos");

    model.materials[0].shader = celShader;

    // numBands: toon quantization steps (2 = hard binary, 20 = near-smooth)
    let numBands = 4.0;
    const numBandsLoc = GetShaderLocation(celShader, "numBands");
    SetShaderValueFloat(celShader, numBandsLoc, numBands);

    // A single spinning directional light, reusing the sandbox's rlights-style helpers
    const lights = [
        CreateLight(LIGHT_DIRECTIONAL, { x: 50.0, y: 50.0, z: 0.0 }, Vector3Zero(), WHITE, celShader)
    ];

    SetTargetFPS(60);

    while (!WindowShouldClose()) {
        camera = UpdateCamera(camera, CAMERA_ORBITAL);

        if (IsKeyPressed(KEY_UP)) { numBands = Math.min(numBands + 1, 20); SetShaderValueFloat(celShader, numBandsLoc, numBands); }
        if (IsKeyPressed(KEY_DOWN)) { numBands = Math.max(numBands - 1, 2); SetShaderValueFloat(celShader, numBandsLoc, numBands); }

        SetShaderValueVec3(celShader, celShader.locs[SHADER_LOC_VECTOR_VIEW], camera.position);

        const t = GetTime();
        lights[0].position = { x: Math.cos(t * 0.5) * 50.0, y: 50.0, z: Math.sin(t * 0.5) * 50.0 };
        UpdateLightValues(celShader, lights[0]);

        if (anims && anims.length > 0) {
            animCurrentFrame += 1.0;
            UpdateModelAnimation(model, anims[0], animCurrentFrame);
            if (animCurrentFrame >= anims[0].keyframeCount) animCurrentFrame = 0;
        }

        BeginDrawing();
            ClearBackground(RAYWHITE);

            BeginMode3D(camera);
                DrawModelEx(model, { x: 0, y: 0, z: 0 }, { x: 1.0, y: 0.0, z: 0.0 }, -90.0, { x: 1.0, y: 1.0, z: 1.0 }, WHITE);
                DrawGrid(10, 1.0);
            EndMode3D();

            DrawText(TextFormat("Toon bands: %.0f (UP/DOWN to change)", numBands), 10, 10, 20, MAROON);
            DrawFPS(10, screenHeight - 30);
        EndDrawing();
    }

    UnloadShader(celShader);
    UnloadTexture(texture);
    UnloadModel(model);
    CloseWindow();
}`
    }
];
