FROM mcr.microsoft.com/devcontainers/python:1-3.10-bookworm

# Install Python dependencies with layer caching
COPY requirements.txt /tmp/requirements.txt
RUN python -m pip install --upgrade pip \
    && pip install --no-cache-dir --prefer-binary -r /tmp/requirements.txt \
    && rm -rf /root/.cache/pip

# Configure Matplotlib to use a writable cache for the vscode user
ENV MPLBACKEND=Agg \
    MPLCONFIGDIR=/home/vscode/.cache/matplotlib
RUN mkdir -p /home/vscode/.cache/matplotlib && chown -R vscode:vscode /home/vscode/.cache

# Warm matplotlib caches to improve first-plot latency as the non-root user
USER vscode
RUN python - <<'PY'
import matplotlib.pyplot as plt
plt.figure(); plt.plot([0,1],[0,1]); plt.close()
print('Matplotlib cache warmed at build time (user: vscode)')
PY

# Switch back to root for any subsequent setup (devcontainer will still use remoteUser)
USER root
