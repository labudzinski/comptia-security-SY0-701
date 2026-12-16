# Builds the single-file site (index.html) from src/ and data/.
#   make          rebuild index.html (only when src/ or data/ changed)
#   make build    rebuild index.html unconditionally
#   make serve    preview on http://localhost:8000

PYTHON ?= python3
TOOLS  := tools

SOURCES := $(wildcard src/*.js src/*.css) data/questions.json data/objectives.json

.PHONY: all build serve check help

all: index.html

build:
	$(PYTHON) -I "$(TOOLS)/build.py"

index.html: $(SOURCES)
	$(PYTHON) -I "$(TOOLS)/build.py"

check:
	@for f in src/*.js; do node --check "$$f" || exit 1; done; echo "JS syntax OK"

serve: index.html
	$(PYTHON) -m http.server 8000

help:
	@sed -n "1,5p" Makefile
