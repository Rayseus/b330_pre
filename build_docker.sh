#!/bin/bash
NAMESPACE="${1:-codebase_b330_app}"
docker build -t "$NAMESPACE" .