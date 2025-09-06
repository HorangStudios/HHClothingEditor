var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(75, 200 / 300, 0.1, 700);
var renderer = new THREE.WebGLRenderer({ antialias: true });
var controls = new THREE.OrbitControls(camera, renderer.domElement);

document.getElementById("preview").prepend(renderer.domElement)
renderer.domElement.id = 'previewCanvas';
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.5;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.color.setHSL(0.1, 1, 0.95);
dirLight.position.set(0, 1.75, -1.75);
dirLight.position.multiplyScalar(30);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.left = - 50;
dirLight.shadow.camera.right = 50;
dirLight.shadow.camera.top = 50;
dirLight.shadow.camera.bottom = - 50;
dirLight.shadow.camera.far = 3500;
dirLight.shadow.bias = - 0.00001;

const sky = new THREE.Sky();
sky.scale.setScalar(450000);
const phi = THREE.MathUtils.degToRad(90);
const theta = THREE.MathUtils.degToRad(180);
const sunPosition = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
sky.material.uniforms.sunPosition.value = sunPosition;
const light = new THREE.AmbientLight(0x404040);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.6);
hemiLight.color.setHSL(0.6, 1, 0.6);
hemiLight.groundColor.setHSL(0.095, 1, 0.75);
hemiLight.position.set(0, 50, 0);

function animate() {
    renderer.render(scene, camera);
    controls.update();
    requestAnimationFrame(animate);
}
animate()

// -----------------------------------------------------------------------------------------------------------------

async function renderPlayerModel(preview = {}) {
    while (scene.children.length > 0) {
        scene.remove(scene.children[0]);
    }

    scene.add(dirLight);
    scene.add(light);
    scene.add(hemiLight);
    scene.add(sky);

    var createPlayer = await playerModel(0xffffff, { colors: {}, ...preview });
    scene.add(createPlayer[0]);

    controls.target.copy(createPlayer[0].position);
    controls.update();
    createPlayer[0].position.y -= 1;
    camera.position.set(0.05475227571965991, 1.6306183051229506, -2.7743932860393827);
    camera.rotation.set(-2.8109962781697724, 0.020066732838869047, 3.134706495521198);
    controls.update();
}

renderPlayerModel();

// -----------------------------------------------------------------------------------------------------------------

function tab(tabName) {
    let tabs = document.getElementsByClassName('tabcontent');
    let tabbutton = document.getElementsByClassName('tabbutton');

    Object.values(tabbutton).forEach(element => {
        const classList = element.className.split(' ');
        if (classList.includes(tabName)) {
            element.classList.add('selected');
        } else {
            element.classList.remove('selected');
        }
    });

    Object.values(tabs).forEach(element => {
        const classList = element.className.split(' ');
        if (classList.includes(tabName)) {
            element.style.display = 'block';
        } else {
            element.style.display = 'none';
        }
    });

    if (renderer.domElement.getClientRects().length !== 0) {
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.setSize(renderer.domElement.getClientRects()[0].width, renderer.domElement.getClientRects()[0].height);
    }
}

// -----------------------------------------------------------------------------------------------------------------

function resize() {
    if (bodyPartSelector.getClientRects().length !== 0) {
        document.getElementById("edit").style.paddingTop = `${bodyPartSelector.getClientRects()[0].height}px`;
        bodyPartSelector.style.marginTop = `-${bodyPartSelector.getClientRects()[0].height}px`;
    } else {
        document.getElementById("edit").style.paddingTop = `20vw`;
        bodyPartSelector.style.marginTop = `-20vw`;
    }
}

window.onresize = resize;

// -----------------------------------------------------------------------------------------------------------------

const bodyPartSelector = document.createElement("div");
bodyPartSelector.id = 'partselector';
document.getElementById("edit").prepend(bodyPartSelector);

const bodyPartSelectorbg = document.createElement("canvas");
bodyPartSelectorbg.id = 'selectorbg';
bodyPartSelector.append(bodyPartSelectorbg);

resize()

Object.keys(parts).forEach(i => {
    const data = parts[i];

    let part = document.createElement("div");
    part.className = 'selectPart';
    part.title = i;

    part.style.width = `${(data.width / 585) * 100}%`;
    part.style.marginLeft = `${(data.x / 585) * 100}%`;

    part.style.height = `${(data.height / 559) * 100}%`;
    part.style.marginTop = `${(data.y / 559) * 100}%`;

    part.onclick = function () {
        let editors = document.getElementsByClassName('anEditor');
        Object.values(editors).forEach(element => {
            const classList = element.className.split(' ');
            if (classList.includes(i)) {
                element.style.display = 'block';
            } else {
                element.style.display = 'none';
            }
        });
    }

    bodyPartSelector.append(part);

    let editorPart = document.createElement("div")
    editorPart.className = `anEditor ${i}`

    document.getElementById("tarball").append(editorPart)

    let tseditor = LC.init(editorPart, {
        imageSize: { width: data.width, height: data.height },
        imageURLPrefix: 'lib/img/'
    });

    tseditor.on('drawingChange', async function () {
        alloftheparts[i] = tseditor.getImage().toDataURL();
        document.getElementById("exselect").href = tseditor.getImage().toDataURL();
        dopreview();
    });
});

async function dopreview() {
    const shirts = await shirtEncoder(alloftheparts);
    document.getElementById("exproject").href = shirts;

    if (document.getElementById("shirtorpants").value == 'shirt') {
        renderPlayerModel({ shirt: shirts });
    } else {
        renderPlayerModel({ pants: shirts });
    }

    const canvas = document.getElementById("shirtPreview");
    canvas.width = 585;
    canvas.height = 559;

    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = shirts;

    await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
    });

    ctx.drawImage(img, 0, 0);
}

var alloftheparts = {};
async function shirtEncoder(stuff) {
    // create canvas
    const canvas = document.getElementById("selectorbg");
    canvas.width = 585;
    canvas.height = 559;

    // create context and fill white
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // load each image sequentially
    for (const element of Object.keys(stuff)) {
        const data = stuff[element];
        const img = new Image();
        img.src = data;

        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
        });

        const x = parts[element].x;
        const y = parts[element].y;
        ctx.drawImage(img, x, y);
    }

    return canvas.toDataURL();
}