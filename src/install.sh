#!/usr/bin/env bash
set -euo pipefail

VERSION="${INPUT_VERSION:-latest}"
INSTALL_URL="${INPUT_INSTALL_URL:-https://get.gregale.dev}"
CACHE_ROOT="${RUNNER_TOOL_CACHE:-${TMPDIR:-/tmp}/gregale-tool-cache}"
INSTALL_DIR="${CACHE_ROOT}/gregale/${VERSION}/bin"
BIN_PATH="${INSTALL_DIR}/gregale"

mkdir -p "${INSTALL_DIR}"

if [ -n "${GREGALE_BIN_OVERRIDE:-}" ] && [ -x "${GREGALE_BIN_OVERRIDE}" ]; then
  cp "${GREGALE_BIN_OVERRIDE}" "${BIN_PATH}"
  chmod 0755 "${BIN_PATH}"
elif [ ! -x "${BIN_PATH}" ]; then
  TMP_SCRIPT="$(mktemp)"
  trap 'rm -f "${TMP_SCRIPT}"' EXIT
  curl -fsSL "${INSTALL_URL}" -o "${TMP_SCRIPT}"
  if [ "${VERSION}" != "latest" ]; then
    GREGALE_VERSION="${VERSION}" GREGALE_INSTALL_DIR="${INSTALL_DIR}" INSTALL_DIR="${INSTALL_DIR}" sh "${TMP_SCRIPT}"
  else
    GREGALE_INSTALL_DIR="${INSTALL_DIR}" INSTALL_DIR="${INSTALL_DIR}" sh "${TMP_SCRIPT}"
  fi
  if [ ! -x "${BIN_PATH}" ] && [ -x "${HOME}/.local/bin/gregale" ]; then
    cp "${HOME}/.local/bin/gregale" "${BIN_PATH}"
    chmod 0755 "${BIN_PATH}"
  fi
fi

if [ ! -x "${BIN_PATH}" ]; then
  echo "::error::gregale binary not found at ${BIN_PATH} after installation" >&2
  exit 1
fi

if [ -n "${GITHUB_PATH:-}" ]; then
  echo "${INSTALL_DIR}" >> "${GITHUB_PATH}"
fi

INSTALLED_VERSION="$("${BIN_PATH}" --version | tr -d '\r' | head -n 1)"

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  {
    echo "version=${INSTALLED_VERSION}"
    echo "bin-path=${BIN_PATH}"
  } >> "${GITHUB_OUTPUT}"
fi

if [ -n "${INPUT_TOKEN:-}" ]; then
  echo "::add-mask::${INPUT_TOKEN}"
  if [ -n "${GITHUB_ENV:-}" ]; then
    DELIM="GREGALE_EOF_$(date +%s)_$$"
    {
      echo "GREGALE_TOKEN<<${DELIM}"
      printf '%s\n' "${INPUT_TOKEN}"
      echo "${DELIM}"
    } >> "${GITHUB_ENV}"
  fi
fi

if [ -n "${INPUT_API_URL:-}" ] && [ -n "${GITHUB_ENV:-}" ]; then
  DELIM="GREGALE_API_EOF_$(date +%s)_$$"
  {
    echo "GREGALE_API_URL<<${DELIM}"
    printf '%s\n' "${INPUT_API_URL}"
    echo "${DELIM}"
  } >> "${GITHUB_ENV}"
fi

echo "Installed gregale (${INSTALLED_VERSION}) at ${BIN_PATH}"
