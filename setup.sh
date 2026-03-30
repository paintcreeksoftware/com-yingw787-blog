#!/usr/bin/env bash
#
# Copies over the environment variables and runs installation of all system
# dependencies.
#
# Confirm the user and group IDs.
echo "User Information:"
echo "-----------------"
echo "Username: $(whoami)"
echo "User ID: $(id -u)"
echo "Group Name: $(id -gn)"
echo "Group ID: $(id -g)"
#
# By default, `bash` runs processes from the working directory of the calling
# process. Since we are copying files back and forth, change to script's
# directory instead.
pushd "$(dirname "$0")" > /dev/null || exit 1
echo "Now running from: $(pwd)"

echo "Updating sysctl configuration..."
sudo sysctl fs.inotify.max_user_watches=524288
sudo sysctl fs.inotify.max_user_instances=8192

popd || exit 1

export SHELL=bash

pnpm setup

export PNPM_HOME="/home/vscode/.local/share/pnpm"

# Install system dependencies as exact.
pnpm install --frozen-lockfile

# Install Claude Code.
npm install -g @anthropic-ai/claude-code

pnpm install -g firebase-tools
