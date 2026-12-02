window.addEventListener("DOMContentLoaded", function () {

    const playButton = document.getElementById("playButton");
    const menu = document.getElementById("menu");
    const loading = document.getElementById("loading");
    const game = document.getElementById("game");
    const canvas = document.getElementById("renderCanvas");

    const pauseButton = document.getElementById("pauseButton");
    const pauseMenu = document.getElementById("pauseMenu");
    const continueButton = document.getElementById("continueButton");
    const exitButton = document.getElementById("exitButton");

    const gameOver = document.getElementById("gameOver");
    const gameOverTitle = document.getElementById("gameOverTitle");
    const gameOverMessage = document.getElementById("gameOverMessage");
    const retryButton = document.getElementById("retryButton");

    const caixaDialogo = document.getElementById("caixaDialogo");
    const dialogoCabecalho = document.getElementById("dialogoCabecalho");
    const dialogoTexto = document.getElementById("dialogoTexto");
    const dialogoOpcoes = document.getElementById("dialogoOpcoes");

    let engine = null;
    let scene = null;
    let renderLoop = null;
    let isPaused = false;
    let transicionando = false;
    let modoVitoria = false;
    let timerRetornoMenu = null;

    let keydownHandler = null;
    let resizeHandler = null;

    let cameraAtual = null;
    let posicoesCameraAtual = [];
    let indiceAtual = 0;
    let hemiLightAtual = null;
    let dirLightAtual = null;

    function aplicarPosicaoCamera(index) {
        if (!cameraAtual || posicoesCameraAtual.length === 0) return;
        if (index !== undefined) {
            indiceAtual = (index + posicoesCameraAtual.length) % posicoesCameraAtual.length;
        }
        const config = posicoesCameraAtual[indiceAtual];
        cameraAtual.target = config.target;
        cameraAtual.alpha = config.alpha;
        cameraAtual.beta = config.beta;
        cameraAtual.radius = config.radius;
    }

    function esconderDialogo() {
        if (!caixaDialogo) return;
        caixaDialogo.classList.add("hidden");
        if (dialogoOpcoes) {
            dialogoOpcoes.innerHTML = "";
        }
    }

    function mostrarDialogo(cabecalho, texto, opcoes) {
        if (!caixaDialogo || !dialogoCabecalho || !dialogoTexto || !dialogoOpcoes) return;

        dialogoCabecalho.textContent = cabecalho;
        dialogoTexto.textContent = texto;
        dialogoOpcoes.innerHTML = "";

        opcoes.forEach(function (opcao) {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.textContent = opcao.texto;
            botao.className = "botaoOpcaoDialogo";
            botao.addEventListener("click", opcao.aoSelecionar);
            dialogoOpcoes.appendChild(botao);
        });

        caixaDialogo.classList.remove("hidden");
    }

    // INICIAR JOGO
    playButton.addEventListener("click", async function () {

        playButton.disabled = true;

        menu.classList.add("hidden");
        loading.classList.remove("hidden");

        try {

            engine = new BABYLON.Engine(canvas, true, { stencil: true });

            scene = await createSceneCela();

            game.classList.remove("hidden");
            loading.classList.add("hidden");

            engine.resize();

            isPaused = false;
            transicionando = false;

            pauseMenu.classList.add("hidden");

            // Loop de renderização
            renderLoop = function () {
                if (scene) {
                    scene.render();
                }
            };

            engine.runRenderLoop(renderLoop);

            // Redimensionamento da tela
            resizeHandler = function () {
                if (engine) {
                    engine.resize();
                }
            };

            window.addEventListener("resize", resizeHandler);

            // Controles do teclado
            keydownHandler = function (event) {
                if (gameOver.open || transicionando) return;

                if (event.key === "Escape") {
                    event.preventDefault();
                    if (event.repeat) return;

                    if (isPaused) {
                        resumeGame();
                    } else {
                        pauseGame();
                    }
                    return;
                }

                if (isPaused) return;

                if (event.key === "w" || event.key === "W") {
                    if (dirLightAtual) {
                        dirLightAtual.setEnabled(!dirLightAtual.isEnabled());
                    }
                } else if (event.key === "s" || event.key === "S") {
                    if (hemiLightAtual) {
                        hemiLightAtual.setEnabled(!hemiLightAtual.isEnabled());
                    }
                } else if (event.key === "ArrowRight") {
                    aplicarPosicaoCamera(indiceAtual + 1);
                } else if (event.key === "ArrowLeft") {
                    aplicarPosicaoCamera(indiceAtual - 1);
                }
            };

            window.addEventListener("keydown", keydownHandler);

        } catch (error) {

            console.error("Erro ao carregar o jogo:", error);

            loading.classList.add("hidden");
            menu.classList.remove("hidden");

            playButton.disabled = false;

            if (scene) {
                scene.dispose();
                scene = null;
            }

            if (engine) {
                engine.dispose();
                engine = null;
            }

            alert("Não foi possível carregar o cenário.");

        }

    });

    // PAUSAR JOGO
    function pauseGame() {
        if (!engine || !scene || isPaused) return;
        isPaused = true;
        engine.stopRenderLoop(renderLoop);
        pauseMenu.classList.remove("hidden");
    }

    // CONTINUAR JOGO
    function resumeGame() {
        if (!engine || !scene || !isPaused) return;
        isPaused = false;
        pauseMenu.classList.add("hidden");
        engine.runRenderLoop(renderLoop);
    }

    // SAIR PARA O MENU PRINCIPAL
    function exitGame() {
        if (timerRetornoMenu) {
            clearTimeout(timerRetornoMenu);
            timerRetornoMenu = null;
        }

        if (gameOver.open) {
            gameOver.close();
        }

        esconderDialogo();

        if (!engine) return;

        if (renderLoop) {
            engine.stopRenderLoop(renderLoop);
        }

        isPaused = false;
        transicionando = false;
        modoVitoria = false;

        if (keydownHandler) {
            window.removeEventListener("keydown", keydownHandler);
            keydownHandler = null;
        }

        if (resizeHandler) {
            window.removeEventListener("resize", resizeHandler);
            resizeHandler = null;
        }

        if (scene) {
            scene.dispose();
            scene = null;
        }

        cameraAtual = null;
        posicoesCameraAtual = [];
        hemiLightAtual = null;
        dirLightAtual = null;

        engine.dispose();
        engine = null;
        renderLoop = null;

        game.classList.add("hidden");
        pauseMenu.classList.add("hidden");
        loading.classList.add("hidden");

        menu.classList.remove("hidden");
        playButton.disabled = false;
    }

    pauseButton.addEventListener("click", pauseGame);
    continueButton.addEventListener("click", resumeGame);
    exitButton.addEventListener("click", exitGame);

    function mostrarGameOver(mensagem) {
        if (timerRetornoMenu) {
            clearTimeout(timerRetornoMenu);
            timerRetornoMenu = null;
        }
        if (engine && renderLoop) {
            engine.stopRenderLoop(renderLoop);
        }
        esconderDialogo();
        modoVitoria = false;
        gameOverTitle.textContent = "GAME OVER";
        gameOverTitle.style.color = "";
        gameOverMessage.textContent = mensagem;
        retryButton.textContent = "Tentar de novo";
        gameOver.showModal();
    }

    function mostrarVitoria(mensagem) {
        if (timerRetornoMenu) {
            clearTimeout(timerRetornoMenu);
            timerRetornoMenu = null;
        }
        if (engine && renderLoop) {
            engine.stopRenderLoop(renderLoop);
        }
        esconderDialogo();
        modoVitoria = true;
        gameOverTitle.textContent = "VITÓRIA!";
        gameOverTitle.style.color = "#4ade80";
        gameOverMessage.textContent = mensagem;
        retryButton.textContent = "Voltar ao menu";
        gameOver.showModal();

        // Volta para o menu automaticamente após exibir a tela de vitória
        timerRetornoMenu = setTimeout(function () {
            exitGame();
        }, 5000);
    }

    gameOver.addEventListener("cancel", function (event) {
        event.preventDefault();
    });

    retryButton.addEventListener("click", function () {
        if (modoVitoria) {
            exitGame();
        } else {
            gameOver.close();
            exitGame();
            playButton.click();
        }
    });

    // TROCA DE CENAS GENÉRICA
    async function trocarCena(fabricaCena) {
        if (!engine || transicionando) return;

        transicionando = true;
        engine.stopRenderLoop(renderLoop);
        esconderDialogo();

        game.classList.add("hidden");
        loading.classList.remove("hidden");

        try {
            if (scene) {
                scene.dispose();
                scene = null;
            }

            scene = await fabricaCena();

            loading.classList.add("hidden");
            game.classList.remove("hidden");
            engine.resize();

            isPaused = false;
            pauseMenu.classList.add("hidden");
            engine.runRenderLoop(renderLoop);
        } catch (error) {
            console.error("Erro ao trocar de cena:", error);
            exitGame();
            alert("Não foi possível carregar o cenário.");
        } finally {
            transicionando = false;
        }
    }

    // INTERAÇÃO COM OBJETOS 3D (HOVER + CLIQUE)
    function configurarInteracoes(novaScene, objetosInterativos, podeInteragirFn, aoClicarObjeto) {
        const highlightLayer = new BABYLON.HighlightLayer("highlightLayer", novaScene);
        let objetoSelecionado = null;

        function removerDestaque() {
            if (objetoSelecionado) {
                const meshes = objetoSelecionado.getChildMeshes
                    ? objetoSelecionado.getChildMeshes()
                    : [];

                meshes.forEach(function (mesh) {
                    highlightLayer.removeMesh(mesh);
                });

                if (objetoSelecionado instanceof BABYLON.AbstractMesh) {
                    highlightLayer.removeMesh(objetoSelecionado);
                }

                canvas.style.cursor = "default";
                objetoSelecionado = null;
            }
        }

        function detectarMouse(event) {
            if (!podeInteragirFn()) {
                removerDestaque();
                return;
            }

            const rect = canvas.getBoundingClientRect();
            const x = (event.clientX - rect.left) * (engine.getRenderWidth() / rect.width);
            const y = (event.clientY - rect.top) * (engine.getRenderHeight() / rect.height);
            const pickInfo = novaScene.pick(x, y);

            if (pickInfo.hit && pickInfo.pickedMesh) {
                const mesh = pickInfo.pickedMesh;
                const objetoEncontrado = objetosInterativos.find(function (obj) {
                    return obj && obj.isEnabled() && (mesh === obj || mesh.isDescendantOf(obj));
                });

                if (objetoEncontrado !== objetoSelecionado) {
                    removerDestaque();

                    if (objetoEncontrado) {
                        objetoSelecionado = objetoEncontrado;
                        canvas.style.cursor = "pointer";

                        const meshes = objetoEncontrado.getChildMeshes
                            ? objetoEncontrado.getChildMeshes()
                            : [];

                        if (objetoEncontrado instanceof BABYLON.AbstractMesh) {
                            meshes.push(objetoEncontrado);
                        }

                        meshes.forEach(function (m) {
                            if (m.getTotalVertices() > 0) {
                                highlightLayer.addMesh(m, BABYLON.Color3.White());
                            }
                        });
                    }
                }
            } else {
                removerDestaque();
            }
        }

        const obsPointer = novaScene.onPointerObservable.add(function (pointerInfo) {
            if (pointerInfo.type === BABYLON.PointerEventTypes.POINTERPICK) {
                if (!podeInteragirFn()) return;

                const objetoClicado = pointerInfo.pickInfo;
                if (!objetoClicado.hit || !objetoClicado.pickedMesh) return;

                const mesh = objetoClicado.pickedMesh;
                const objetoInterativo = objetosInterativos.find(function (objeto) {
                    return objeto && objeto.isEnabled() && (mesh === objeto || mesh.isDescendantOf(objeto));
                });

                if (objetoInterativo && aoClicarObjeto) {
                    aoClicarObjeto(objetoInterativo);
                }
            }
        });

        canvas.addEventListener("pointermove", detectarMouse);
        canvas.addEventListener("pointerleave", removerDestaque);

        novaScene.onDisposeObservable.add(function () {
            canvas.removeEventListener("pointermove", detectarMouse);
            canvas.removeEventListener("pointerleave", removerDestaque);
            novaScene.onPointerObservable.remove(obsPointer);
            removerDestaque();
        });
    }

    // =========================================================
    // CENA 1: CELA DO PROTAGONISTA
    // =========================================================
    async function createSceneCela() {

        const novaScene = new BABYLON.Scene(engine);

        const camera = new BABYLON.ArcRotateCamera(
            "camera",
            0,
            Math.PI - 0.15,
            8,
            new BABYLON.Vector3(0, 0, 0),
            novaScene
        );

        const posicoesCamera = [
            {
                target: new BABYLON.Vector3(0, 2.9, 0),
                alpha: 0,
                beta: Math.PI / 3,
                radius: 6
            },
            {
                target: new BABYLON.Vector3(-1, 2.2, 0),
                alpha: 0,
                beta: 0.05,
                radius: 5
            },
            {
                target: new BABYLON.Vector3(0, 0, 0),
                alpha: 0,
                beta: Math.PI - 0.15,
                radius: 8
            },
            {
                target: new BABYLON.Vector3(4, 2.5, -0.5),
                alpha: 0,
                beta: Math.PI / 2,
                radius: 5
            },
            {
                target: new BABYLON.Vector3(0, 2.5, 0),
                alpha: Math.PI / 3,
                beta: Math.PI / 2,
                radius: 3
            },
            {
                target: new BABYLON.Vector3(0, 2.5, 0),
                alpha: -Math.PI / 3,
                beta: Math.PI / 2,
                radius: 3
            },
            {
                target: new BABYLON.Vector3(-0.8, 2.5, 0),
                alpha: Math.PI + 0.4,
                beta: Math.PI / 2,
                radius: 3
            },
            {
                target: new BABYLON.Vector3(-0.5, 2.5, 0),
                alpha: Math.PI,
                beta: Math.PI / 2,
                radius: 3
            },
            {
                target: new BABYLON.Vector3(-1.1, 0.9, 1.5),
                alpha: -Math.PI / 4,
                beta: Math.PI / 2.6,
                radius: 3.4
            }
        ];

        cameraAtual = camera;
        posicoesCameraAtual = posicoesCamera;

        const hemiLight = new BABYLON.HemisphericLight(
            "hemiLight",
            new BABYLON.Vector3(0, 1, 0),
            novaScene
        );
        hemiLight.intensity = 1.0;

        const dirLight = new BABYLON.DirectionalLight(
            "dirLight",
            new BABYLON.Vector3(-1, -2, -1),
            novaScene
        );
        dirLight.position = new BABYLON.Vector3(5, 10, 5);
        dirLight.intensity = 0.5;

        hemiLightAtual = hemiLight;
        dirLightAtual = dirLight;

        let introEmAndamento = true;
        aplicarPosicaoCamera(3);

        const modelos = await Promise.all([
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "Cama.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "Poster.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "PrisaoCaixa.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "stickman.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "anim_cela.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "guarda.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "tampa_buraco.glb", novaScene)
        ]);

        const cama = modelos[0].meshes[0];
        cama.rotation = new BABYLON.Vector3(0, Math.PI / 2, 0);

        const poster = modelos[1].meshes[0];
        poster.rotation = new BABYLON.Vector3(0, Math.PI / 2, 0);

        const prisao = modelos[2].meshes[0];
        prisao.rotation = new BABYLON.Vector3(0, Math.PI / 2, 0);
        prisao.setEnabled(false);

        const stickman = modelos[3].meshes[0];

        const animCelaResult = modelos[4];
        const animCelaMesh = animCelaResult.meshes[0];
        if (animCelaMesh) {
            animCelaMesh.name = "anim_cela";
            animCelaMesh.rotationQuaternion = null;
            animCelaMesh.rotation = new BABYLON.Vector3(0, Math.PI / 2, 0);
        }

        const guarda = modelos[5].meshes[0];

        const tampaBuraco = modelos[6].meshes[0];
        tampaBuraco.rotation = new BABYLON.Vector3(0, Math.PI / 2, 0);

        stickman.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        stickman.position = new BABYLON.Vector3(0, 2.9, 0);
        stickman.rotation = new BABYLON.Vector3(0, 0, 0);

        guarda.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        guarda.position = new BABYLON.Vector3(0, 2.9, 1);
        guarda.rotation = new BABYLON.Vector3(0, 0, 0);

        cama.name = "cama";
        poster.name = "poster";
        prisao.name = "prisao";
        stickman.name = "stickman";
        guarda.name = "guarda";
        tampaBuraco.name = "tampa_buraco";

        // Ajusta a câmera dedicada para olhar diretamente para a tampa do buraco
        tampaBuraco.computeWorldMatrix(true);
        const limitesTampa = tampaBuraco.getHierarchyBoundingVectors(true);
        posicoesCamera[8].target = new BABYLON.Vector3(
            (limitesTampa.min.x + limitesTampa.max.x) / 2,
            (limitesTampa.min.y + limitesTampa.max.y) / 2 + 0.35,
            (limitesTampa.min.z + limitesTampa.max.z) / 2
        );

        const animIntro = animCelaResult.animationGroups[0] || null;

        function finalizarIntro() {
            if (!introEmAndamento) return;
            introEmAndamento = false;

            if (animIntro) {
                animIntro.goToFrame(animIntro.to);
                animIntro.stop();
            }

            aplicarPosicaoCamera(3);
            prisao.setEnabled(true);
        }

        if (animCelaResult.animationGroups.length > 0) {
            animCelaResult.animationGroups.forEach(function (ag) {
                ag.loopAnimation = false;
                ag.reset();
                ag.play(false);
            });

            animIntro.onAnimationGroupEndObservable.addOnce(function () {
                finalizarIntro();
            });
        } else {
            finalizarIntro();
        }

        configurarInteracoes(
            novaScene,
            [tampaBuraco, stickman, cama, poster, guarda],
            function () {
                return !isPaused && !introEmAndamento && !transicionando && !gameOver.open;
            },
            function (objetoInterativo) {
                if (objetoInterativo === tampaBuraco) {
                    trocarCena(createSceneCorredor);
                } else if (objetoInterativo === cama) {
                    mostrarGameOver(
                        "O protagonista é um detento exemplar: sabe respeitar as regras, não se envolve em brigas e passa os dias trabalhando e estudando. Sua pena é reduzida drasticamente até que, alguns anos depois, ele finalmente recebe a liberdade, pronto para recomeçar. Você ainda recebe um GAME OVER, porque ser um cidadão exemplar não tem a mínima graça."
                    );
                } else if (objetoInterativo === poster) {
                    mostrarGameOver(
                        "A cela do protagonista ficava em um andar mais alto. Ele cai de uma grande altura, se estropia todo e é levado ao hospital. Sua pena aumenta. Extra: ele perdeu todos os dentes e vai ficar banguela para sempre."
                    );
                }
            }
        );

        return novaScene;
    }

    // =========================================================
    // CENA 2: CORREDOR (USANDO corredor.glb)
    // =========================================================
    async function createSceneCorredor() {

        const novaScene = new BABYLON.Scene(engine);
        novaScene.clearColor = new BABYLON.Color4(0.04, 0.06, 0.1, 1);

        const camera = new BABYLON.ArcRotateCamera(
            "cameraCorredor",
            0.2,
            Math.PI / 2.3,
            4.2,
            new BABYLON.Vector3(-4.95, 1.6, -5.84),
            novaScene
        );

        const posicoesCamera = [
            {
                target: new BABYLON.Vector3(-4.95, 1.6, -5.84),
                alpha: 0.2,
                beta: Math.PI / 2.3,
                radius: 4.2
            },
            {
                target: new BABYLON.Vector3(-4.95, 1.6, -5.84),
                alpha: -0.25,
                beta: Math.PI / 2.4,
                radius: 3.8
            },
            {
                target: new BABYLON.Vector3(-4.95, 1.6, -5.84),
                alpha: Math.PI / 2,
                beta: Math.PI / 2.5,
                radius: 2.5
            },
            {
                target: new BABYLON.Vector3(-4.95, 1.6, -5.84),
                alpha: -Math.PI / 2,
                beta: Math.PI / 2.5,
                radius: 2.5
            }
        ];

        cameraAtual = camera;
        posicoesCameraAtual = posicoesCamera;

        const hemiLight = new BABYLON.HemisphericLight(
            "hemiLightCorredor",
            new BABYLON.Vector3(0, 1, 0),
            novaScene
        );
        hemiLight.intensity = 0.9;

        const dirLight = new BABYLON.DirectionalLight(
            "dirLightCorredor",
            new BABYLON.Vector3(-0.5, -1, 0.5),
            novaScene
        );
        dirLight.position = new BABYLON.Vector3(2, 8, -3);
        dirLight.intensity = 0.65;

        const luzPonto = new BABYLON.PointLight(
            "luzCentralCorredor",
            new BABYLON.Vector3(-4.95, 4.6, -5.84),
            novaScene
        );
        luzPonto.intensity = 0.85;

        hemiLightAtual = hemiLight;
        dirLightAtual = dirLight;

        aplicarPosicaoCamera(0);

        const modelosCorredor = await Promise.all([
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "corredor.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "guarda.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "stickman.glb", novaScene)
        ]);

        // Guarda deitado no chão do corredor
        const guardaContainer = new BABYLON.TransformNode("guardaCaido", novaScene);
        const guardaMesh = modelosCorredor[1].meshes[0];
        guardaMesh.parent = guardaContainer;
        guardaMesh.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        guardaContainer.rotation = new BABYLON.Vector3(0, 0, -Math.PI / 2);
        guardaContainer.position = new BABYLON.Vector3(-4.0, 0.87, -5.84);

        // Stickman em cima do policial
        const stickmanMesh = modelosCorredor[2].meshes[0];
        stickmanMesh.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        stickmanMesh.position = new BABYLON.Vector3(-4.95, 3.35, -5.84);

        configurarInteracoes(
            novaScene,
            [guardaContainer, stickmanMesh],
            function () {
                return !isPaused && !transicionando && !gameOver.open;
            },
            null
        );

        mostrarDialogo(
            "SALA 2 — CORREDOR",
            "O protagonista cai em cima de um guarda, e ele desmaia instantaneamente. Felizmente não haviam mais guardas por perto. O que roubamos do guarda?",
            [
                {
                    texto: "Molho de chaves + Revólver",
                    aoSelecionar: function () {
                        mostrarVitoria(
                            "Você pegou o molho de chaves e o revólver do guarda caído! O protagonista percorre os corredores, abre a cela de seu melhor amigo com a chave e os dois escapam rapidamente da prisão."
                        );
                    }
                },
                {
                    texto: "Uniforme do guarda",
                    aoSelecionar: function () {
                        trocarCena(createSceneRefeitorio);
                    }
                }
            ]
        );

        return novaScene;
    }

    // =========================================================
    // CENA 3: REFEITÓRIO (DISFARÇADO DE GUARDA)
    // =========================================================
    async function createSceneRefeitorio() {

        const novaScene = new BABYLON.Scene(engine);
        novaScene.clearColor = new BABYLON.Color4(0.06, 0.08, 0.12, 1);

        const camera = new BABYLON.ArcRotateCamera(
            "cameraRefeitorio",
            -Math.PI / 2.2,
            Math.PI / 2.4,
            5.5,
            new BABYLON.Vector3(0, 1.0, 0),
            novaScene
        );

        const posicoesCamera = [
            {
                target: new BABYLON.Vector3(0, 1.0, 0),
                alpha: -Math.PI / 2.2,
                beta: Math.PI / 2.4,
                radius: 5.5
            },
            {
                target: new BABYLON.Vector3(0, 1.1, 0),
                alpha: 0.25,
                beta: Math.PI / 2.3,
                radius: 4.5
            },
            {
                target: new BABYLON.Vector3(0, 1.1, 0),
                alpha: Math.PI - 0.25,
                beta: Math.PI / 2.3,
                radius: 4.5
            }
        ];

        cameraAtual = camera;
        posicoesCameraAtual = posicoesCamera;

        const hemiLight = new BABYLON.HemisphericLight(
            "hemiLightRefeitorio",
            new BABYLON.Vector3(0, 1, 0),
            novaScene
        );
        hemiLight.intensity = 1.0;

        const dirLight = new BABYLON.DirectionalLight(
            "dirLightRefeitorio",
            new BABYLON.Vector3(-0.6, -1, 0.5),
            novaScene
        );
        dirLight.position = new BABYLON.Vector3(4, 8, -4);
        dirLight.intensity = 0.7;

        hemiLightAtual = hemiLight;
        dirLightAtual = dirLight;

        aplicarPosicaoCamera(0);

        const modelosRefeitorio = await Promise.all([
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "refeitório.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "guarda.glb", novaScene),
            BABYLON.SceneLoader.ImportMeshAsync("", "./assets/", "guarda.glb", novaScene)
        ]);

        const refeitorio = modelosRefeitorio[0].meshes[0];
        refeitorio.scaling = new BABYLON.Vector3(0.25, 0.25, 0.25);

        const guardaRefeitorio = modelosRefeitorio[1].meshes[0];
        guardaRefeitorio.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        guardaRefeitorio.position = new BABYLON.Vector3(1.3, 2.07, 0);

        const protagContainer = new BABYLON.TransformNode("protagonistaRefeitorio", novaScene);
        const protagonistaRefeitorio = modelosRefeitorio[2].meshes[0];
        protagonistaRefeitorio.parent = protagContainer;
        protagonistaRefeitorio.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        protagContainer.position = new BABYLON.Vector3(-1.3, 2.07, 0);
        protagContainer.rotation = new BABYLON.Vector3(0, Math.PI, 0);

        configurarInteracoes(
            novaScene,
            [guardaRefeitorio, protagContainer],
            function () {
                return !isPaused && !transicionando && !gameOver.open;
            },
            null
        );

        function perguntarAniversario() {
            mostrarDialogo(
                "SALA 3 — REFEITÓRIO",
                "Você errou o nome. O guarda fica desconfiado! Ele explica que fraudar identidades é comum já que todos os stickmen são iguais: \"Se você é realmente o meu amigo, certamente se lembrará do nosso código secreto: o meu aniversário!\". O que você responde?",
                [
                    {
                        texto: "04/08/1984",
                        aoSelecionar: function () {
                            mostrarVitoria(
                                "Você acertou a data do aniversário! O guarda acredita que você é mesmo o amigo dele, aceita trocar de posto e o protagonista consegue escapar junto com seu melhor amigo."
                            );
                        }
                    },
                    {
                        texto: "08/04/1984",
                        aoSelecionar: function () {
                            mostrarGameOver(
                                "Você é arrastado de volta para sua cela por ser um impostor e um péssimo amigo. O guarda original retoma o seu posto, e assim como você, ele também não consegue recordar o aniversário do guarda do refeitório, destruindo de vez uma amizade de 5 anos."
                            );
                        }
                    },
                    {
                        texto: "08/04/1988",
                        aoSelecionar: function () {
                            mostrarGameOver(
                                "Você é arrastado de volta para sua cela por ser um impostor e um péssimo amigo. O guarda original retoma o seu posto, e assim como você, ele também não consegue recordar o aniversário do guarda do refeitório, destruindo de vez uma amizade de 5 anos."
                            );
                        }
                    }
                ]
            );
        }

        mostrarDialogo(
            "SALA 3 — REFEITÓRIO",
            "Disfarçado com o uniforme do guarda, o protagonista encontra seu amigo nas celas e vai negociar a troca de posição no refeitório. O guarda de bigode confere sua identificação e o cumprimenta amigavelmente. Você lembra que há três guardas de bigode lá. Como vai chamá-lo?",
            [
                {
                    texto: "\"Oi Adrian\"",
                    aoSelecionar: function () {
                        mostrarVitoria(
                            "Você acertou o nome do guarda! Ele acredita no disfarce, aceita trocar de posto no refeitório e o protagonista escapa da prisão junto com seu melhor amigo."
                        );
                    }
                },
                {
                    texto: "\"Oi Adriano\"",
                    aoSelecionar: perguntarAniversario
                },
                {
                    texto: "\"Oi Adriel\"",
                    aoSelecionar: perguntarAniversario
                }
            ]
        );

        return novaScene;
    }

});
