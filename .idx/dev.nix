const SmarterElection = artifacts.require("./SmarterElection.sol");
const truffleAssert = require('truffle-assertions');

contract("SmarterElection", function (accounts) {
  let contract;
  const contractOwner = accounts[0];
  const anotherUser = accounts[1];

  beforeEach(async () => {
    contract = await SmarterElection.new();
  });

  // ... other tests

  it("should allow only the owner to add a candidate", async () => {
    // This transaction should succeed because it's called by the contract owner.
    await contract.addCandidate("Candidate A", { from: contractOwner });

    // This transaction should fail because it's not called by the contract owner.
    // We use truffle-assertions to check for the revert.
    await truffleAssert.reverts(
      contract.addCandidate("Candidate B", { from: anotherUser }),
      "Ownable: caller is not the owner"
    );
  });
});
# Para aprender más sobre cómo usar Nix para configurar tu entorno
# visita: https://developers.google.com/idx/guides/customize-idx-env
{ pkgs, ... }: {
  channel = "stable-24.05";

  packages = [
    pkgs.nodejs_20
    pkgs.nodePackages.npm
    pkgs.nodePackages.nodemon
    pkgs.postgresql
  ];

  env = {
    POSTGRES_USER = "postgres";
    POSTGRES_DB = "laborum";
    POSTGRES_PASSWORD = "SENA2025";
    PGDATA = "/home/user/.local/share/postgres";
  };

  idx = {
    extensions = [
      "google.gemini-cli-vscode-ide-companion"
      "dbaeumer.vscode-eslint"
    ];

    # Abre estos archivos al iniciar el espacio de trabajo.
    openFiles = ["server.js", ".idx/dev.nix", "database.sql"];

    previews = {
      enable = true;
      previews = {
        web = {
          command = ["nodemon" "server.js"];
          manager = "web";
        };
      };
    };

    workspace = {
      onCreate = {
        npm-install = "npm install";
      };

      # Script robusto para reconstruir la base de datos en cada inicio.
      onStart = {
        init-db = ''
          # Iniciar PostgreSQL si no se está ejecutando.
          if ! pg_isready -q; then
            initdb -D "$PGDATA" || true # Solo inicializa si el directorio está vacío.
            pg_ctl -D "$PGDATA" -l "$PGDATA/logfile" start
            sleep 2 # Dar tiempo al servidor para que arranque.
          fi

          # Recrear la base de datos para asegurar un estado limpio.
          dropdb --if-exists "$POSTGRES_DB"
          createdb "$POSTGRES_DB"
          
          # Ejecutar el script de inicialización para crear el nuevo esquema y las tablas.
          npm run db:init
        '';
      };
    };
  };
}