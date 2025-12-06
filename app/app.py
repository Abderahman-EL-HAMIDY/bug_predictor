from flask import Flask, request, render_template, jsonify
import pandas as pd
import joblib
import ast, math, tempfile
from git import Repo
import traceback

app = Flask(__name__)

model = joblib.load("models/ensemble_promise_model.pkl")


def extract_features(code_text):
    lines = code_text.split("\n")
    loc = len(lines)
    lOCode = sum(
        1 for line in lines if line.strip() and not line.strip().startswith("#")
    )
    lOComment = sum(1 for line in lines if line.strip().startswith("#"))
    lOBlank = sum(1 for line in lines if not line.strip())
    locCodeAndComment = lOCode + lOComment

    try:
        tree = ast.parse(code_text)
    except Exception:
        tree = None

    branchCount = 0
    operators = []
    operands = []

    if tree:
        for node in ast.walk(tree):
            if isinstance(node, (ast.If, ast.For, ast.While, ast.Try, ast.With)):
                branchCount += 1
            if isinstance(node, ast.BinOp):
                operators.append(type(node.op).__name__)
            if isinstance(node, ast.UnaryOp):
                operators.append(type(node.op).__name__)
            if isinstance(node, ast.Compare):
                for op in node.ops:
                    operators.append(type(op).__name__)
            if isinstance(node, ast.Name):
                operands.append(node.id)
            if isinstance(node, ast.Num):
                operands.append(str(node.n))
            if isinstance(node, ast.Constant):
                operands.append(str(node.value))
            if isinstance(node, ast.Str):
                operands.append(node.s)

    uniq_Op = len(set(operators))
    total_Op = len(operators)
    uniq_Opnd = len(set(operands))
    total_Opnd = len(operands)

    n1 = uniq_Op
    n2 = uniq_Opnd
    N1 = total_Op
    N2 = total_Opnd
    n_total = n1 + n2
    N_total = N1 + N2
    try:
        v = N_total * math.log2(n_total) if n_total > 0 else 0
    except:
        v = 0
    l = (2 * n2 / n1) if n1 != 0 else 0
    d = (n1 / 2) * (N2 / n2) if n2 != 0 else 0
    i = v / d if d != 0 else 0
    e = d * v
    b = e / 3000 if e != 0 else 0
    t = e / 18 if e != 0 else 0
    v_g, ev_g, iv_g = v, e, i

    features = pd.DataFrame(
        [
            [
                loc,
                v_g,
                ev_g,
                iv_g,
                n_total,
                v,
                l,
                d,
                i,
                e,
                b,
                t,
                lOCode,
                lOComment,
                lOBlank,
                locCodeAndComment,
                uniq_Op,
                uniq_Opnd,
                total_Op,
                total_Opnd,
                branchCount,
            ]
        ],
        columns=[
            "loc",
            "v(g)",
            "ev(g)",
            "iv(g)",
            "n",
            "v",
            "l",
            "d",
            "i",
            "e",
            "b",
            "t",
            "lOCode",
            "lOComment",
            "lOBlank",
            "locCodeAndComment",
            "uniq_Op",
            "uniq_Opnd",
            "total_Op",
            "total_Opnd",
            "branchCount",
        ],
    )
    return features


def analyze_git_repo(repo_url):
    tmp_dir = tempfile.mkdtemp()
    repo = Repo.clone_from(repo_url, tmp_dir)
    results = {}

    for file_path in repo.git.ls_files().splitlines():
        if not file_path.endswith(".py"):
            continue
        file_scores = []
        for commit in repo.iter_commits(paths=file_path):
            try:
                blob = commit.tree / file_path
                code_text = blob.data_stream.read().decode("utf-8", errors="ignore")
                features = extract_features(code_text)
                score = model.predict_proba(features)[:, 1][0]
                file_scores.append(score)
            except:
                continue
        if file_scores:
            results[file_path] = max(file_scores)
    return results


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    code_text = ""
    git_url = request.form.get("git_url", "").strip()
    if "code_file" in request.files and request.files["code_file"].filename != "":
        code_text = request.files["code_file"].read().decode("utf-8")
    elif "code_text" in request.form and request.form["code_text"].strip() != "":
        code_text = request.form["code_text"]

    try:
        if git_url:
            results = analyze_git_repo(git_url)
            return jsonify({"type": "git", "results": results})
        else:
            features = extract_features(code_text)
            score = model.predict_proba(features)[:, 1][0]
            label = (
                "Low Risk"
                if score < 0.35
                else ("Medium Risk" if score < 0.65 else "High Risk")
            )
            color = "green" if score < 0.35 else ("orange" if score < 0.65 else "red")
            return jsonify(
                {
                    "type": "file_or_code",
                    "risk_score": round(float(score), 3),
                    "label": label,
                    "color": color,
                }
            )
    except Exception:
        traceback.print_exc()
        return jsonify({"error": "Failed to predict"}), 500


if __name__ == "__main__":
    app.run(debug=True)
