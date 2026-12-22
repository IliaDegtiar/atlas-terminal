# Atlas — macro terminal

Static reader of the monthly macro review. Information only, not investment advice.

## Docker

    docker build -t atlas-terminal https://github.com/IliaDegtiar/atlas-terminal.git#main
    docker run -d -p 8080:80 atlas-terminal

Open http://localhost:8080. The container loads pages from the publisher site (internet required).
